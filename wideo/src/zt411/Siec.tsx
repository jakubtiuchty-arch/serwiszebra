import React from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Kadr, V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { IOQ, PR as PRAWE, bieg, czerwono, jasno, lerp3, lot, type Kl } from '../zt231/Film'
import { Kabel } from '../zt231/dodatki'
import { Klodka, Licznik, krec, szarp, szerLicznika, WYS_L, type Miejsce } from '../zt231/Siec'
import { LISTA_SIEC, type StanEkranu } from './ekrany'
import { X_DR, YT_DR, ZLACZA, Z_TYLU, type Drukarka } from './model'
import { ZIEL, ZOLTE, azK, cien, miesz, panel, scenaKoncowa, tylkoPustka, utworzFilm, zalane, type Budowa, type Koniec, type St } from './Zestaw'

// Drukarka ZT411/ZT421 bez sieci: na ekranie Printer Info adres 0.0.0.0 (port filmu ZT231 „brak sieci”).
// Motyw: licznik z bębnami. Cztery bębny to cztery człony adresu; kręcą się, szarpią i stają na zerach, dopóki drukarka nie dostanie adresu.
// ZT421 różni się tylko szerokością (H.W): kadry ogólne odsuwają się o F, środek przesuwa się o W/2.

// ───────────────────────── licznik z bębnami (klasa z serii ZT231) ─────────────────────────

/** licznik z serii ZT231 używa z drukarki tylko grupy sceny i listy zerowania, które model ZT411 ma tak samo */
type D231 = ConstructorParameters<typeof Licznik>[0]
const licznik = (d: Drukarka, L: string[][]) => new Licznik(d as unknown as D231, L)

/** miejsce nad drukarką ZT411/ZT421 i za nią dla rzeczy o proporcji prop, całej w kadrze c (tak samo liczy haslo z zestawu) */
const miejsceNad = (W: number, c: Kadr, prop: number, o: { gl?: number; szer?: number; maxH?: number } = {}): { poz: V3; h: number; a: number } => {
  const { gl = 30, szer = 0.82, maxH = 15 } = o
  const a = azK(c)
  const f: V3 = [-Math.sin(a), 0, -Math.cos(a)]
  const bok: V3 = [Math.cos(a), 0, -Math.sin(a)]
  const gl0 = (p: V3) => (p[0] - c.poz[0]) * f[0] + (p[2] - c.poz[2]) * f[2]
  const D = gl0([f[0] * gl, 0, f[2] * gl])
  const el = Math.atan2(c.poz[1] - c.cel[1], Math.hypot(c.poz[0] - c.cel[0], c.poz[2] - c.cel[2]))
  const pol = ((c.fov ?? 28) * Math.PI) / 360
  const yG = c.poz[1] + D * Math.tan(pol - el)
  const yD = c.poz[1] - D * Math.tan(pol + el)
  let linia = yD
  for (const x of [X_DR[0], X_DR[1] + W]) for (const z of [-25, 25]) linia = Math.max(linia, c.poz[1] + ((YT_DR - c.poz[1]) * D) / gl0([x, 0, z]))
  const dol = linia + 1.4
  const gorny = yG - 0.05 * (yG - yD)
  const szK = 2 * (D / Math.cos(el)) * Math.tan(pol) * (16 / 9)
  const h = Math.min(maxH, gorny - dol, (szer * szK) / prop)
  const bokC = c.cel[0] * bok[0] + c.cel[2] * bok[2]
  return { poz: [f[0] * gl + bok[0] * bokC, dol + h / 2 + 0.35 * (gorny - dol - h), f[2] * gl + bok[2] * bokC], h, a }
}
const nad = (W: number, c: Kadr, n = 4): Miejsce => {
  const { poz, h, a } = miejsceNad(W, c, szerLicznika(n) / WYS_L)
  return { poz, sk: h / WYS_L, a }
}
/** punkt na licu licznika: x, y w jego własnych centymetrach, z = przed licem */
const naLicu = (m: Miejsce, x: number, y = 0, z = 0): V3 => [m.poz[0] + m.sk * (x * Math.cos(m.a) + z * Math.sin(m.a)), m.poz[1] + m.sk * y, m.poz[2] + m.sk * (-x * Math.sin(m.a) + z * Math.cos(m.a))]
/** 0 z przodu, 1 z tyłu drukarki: światło przechodzi razem z kamerą */
const zaTyl = (c: Kadr) => k(c.poz[2], 30, -30)

/** bębny adresu: [zero, kreska = brak adresu, człon gotowego adresu, reszta tylko miga w ruchu] */
const ADRES = ['192', '168', '0', '13']
const BEBNY = [
  ['0', '–', '192', '47', '210', '8', '133', '76'],
  ['0', '–', '168', '95', '12', '241', '60', '187'],
  ['0', '–', '0', '34', '172', '5', '118', '229'],
  ['0', '–', '13', '201', '66', '149', '27', '90'],
]
const N = 8
const ZERO = 0
const KRESKA = 1
const CEL = 2

// ───────────────────────── router i kable ─────────────────────────

const RT: V3 = [-48, 0, -34]
const RT_Y = 2.72
const naRouterze = (x: number, y: number, z: number): V3 => [RT[0] + x * Math.cos(RT_Y) + z * Math.sin(RT_Y), y, RT[2] - x * Math.sin(RT_Y) + z * Math.cos(RT_Y)]
/** środek gniazda nr i routera (tak samo liczy d.dod.gniazdoRoutera) */
const PORT = (i: number): V3 => naRouterze(-5.6 + 2.7 * i + 0.2, 2.1, 6.1)
const LAN = ZLACZA.lan
/** kabel sieciowy za wtyczką: w dół obok płyty złącz i po podłodze do routera */
const DROGA_K = (druk: number): V3[] => [[-8.9, 9.5, Z_TYLU - 9.5 - druk], [-15, 0.5, Z_TYLU - 16 - 0.5 * druk], [-31, 0.45, Z_TYLU - 22]]
/** kabel zasilania wpięty na stałe (drukarka jest włączona): schodzi na podłogę i odchodzi do tyłu */
const ZAS_OGON: V3[] = [[-12.2, 8, Z_TYLU - 7.5], [-13.4, 0.5, Z_TYLU - 13], [-17, 0.45, Z_TYLU - 60]]

type Moje = { adres: Licznik; cyfra: Licznik; wt: THREE.Group; wt2: THREE.Group; kab: Kabel }
const MOJE = new WeakMap<Drukarka, Moje>()
/** prywatne części modelu potrzebne w tym filmie: wtyczka i kabel sieciowy przy drukarce, diody przy gnieździe */
const zlacza = (d: Drukarka) => ({ sr: d['sr'], kable: d['kable'] })
const moje = (d: Drukarka): Moje => {
  let m = MOJE.get(d)
  if (m) return m
  // drugi kabel sieciowy, żeby „inny kabel” było widać: taka sama wtyczka jak w drukarce i w routerze, szara osłona
  const szary = new THREE.MeshStandardMaterial({ color: '#5F6B75', roughness: 0.5 })
  const wt = new THREE.Group()
  const b = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.9, 2.2, 3, 0.15), szary)
  b.castShadow = b.receiveShadow = true
  b.position.z = -1.1
  wt.add(b)
  // wtyczka w routerze: klon z dodatków, niebieska osłonka zamieniona na szarą
  const wt2 = d.dod.wtykRJ2.clone()
  wt2.traverse((x) => {
    const s = x as THREE.Mesh
    const m = s.material as THREE.MeshStandardMaterial | undefined
    if (s.isMesh && m && !m.transparent && m.color && m.color.b > m.color.r + 0.15) s.material = szary
  })
  const kab = new Kabel(0.3, szary, 110)
  d.g.add(wt, wt2, kab.m)
  const schowaj = () => {
    kab.m.visible = wt.visible = wt2.visible = false
    zlacza(d).kable.lan?.m.position.set(0, 0, 0)
  }
  schowaj()
  d.poZeruj.push(schowaj)
  m = { adres: licznik(d, BEBNY), cyfra: licznik(d, [['0', '1', '2', '3', '4', '5', '–']]), wt, wt2, kab }
  MOJE.set(d, m)
  return m
}
/** szary kabel ułożony tak samo jak niebieski; druk = ile cm wtyczka wystaje z drukarki, wys = z routera, up = uniesiony nad scenę */
const drugiKabel = (d: Drukarka, druk: number, port: V3, wys: number, up: number) => {
  const { wt, wt2, kab } = moje(d)
  const [x, y] = LAN
  const z = Z_TYLU - 0.3 - druk
  const v: V3 = [Math.sin(RT_Y), 0, Math.cos(RT_Y)]
  const q = (l: number): V3 => [port[0] + v[0] * l, port[1] + up, port[2] + v[2] * l]
  wt.visible = wt2.visible = kab.m.visible = true
  wt.position.set(x, y + up, z)
  wt2.position.set(...q(wys))
  wt2.rotation.set(0, RT_Y, 0)
  const z1 = z - 2.2
  kab.ustaw([[x, y + up, z1 + 0.05], [x, y + up, z1 - 1.5], [x, y - 0.4 + up, z1 - 4], ...DROGA_K(druk).map(([a, b, c]) => [a, b + up, c] as V3), q(wys + 7), q(wys + 3.2)])
}

// ───────────────────────── ekrany na wielkim bębnie (jak w serii ZT231) ─────────────────────────

type Sciana = { od: number; e: StanEkranu | ((t: number) => StanEkranu) }
const RB = 17 // przy tym promieniu i kroku sąsiednie ekrany nie przecinają bieżącego
const KROK = 1.3
const WALEC = new WeakMap<Drukarka, THREE.Mesh>()
const bebenEkranow = (d: Drukarka, t: number, P: Sciana[], x: number, Y: number) => {
  tylkoPustka(d)
  let m = WALEC.get(d)
  if (!m) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(RB - 0.12, RB - 0.12, 9.6, 90), new THREE.MeshPhysicalMaterial({ color: '#1B2733', roughness: 0.55, clearcoat: 0.2 }))
    b.geometry.rotateZ(Math.PI / 2)
    b.receiveShadow = true
    b.visible = false
    d.g.add(b)
    d.poZeruj.push(() => (b.visible = false))
    WALEC.set(d, (m = b))
  }
  const p = P.slice(1).reduce((s, q) => s + k(t, q.od - 0.04, q.od + 0.34, IOQ) + 0.012 * drga(t, q.od + 0.34, 7, 9), 0)
  m.visible = true
  m.position.set(x, Y, -RB)
  m.rotation.x = p * KROK
  P.forEach((q, i) => {
    const a = (i - p) * KROK
    if (Math.abs(a) > 1.27) return // w spoczynku widać sam bieżący ekran i bęben
    d.plansza(i % 7, typeof q.e === 'function' ? q.e(t) : q.e, [x, Y + RB * Math.sin(a), RB * Math.cos(a) - RB], [-a, 0, 0], 1.15)
  })
}

/** kłódka z polem hasła (umowny znak, nie ekran drukarki): kropki wpadają od ha, po ostatniej pałąk się otwiera */
export const trybChroniony = (B: Budowa, q: { od: number; ha: number; otw: number; doo: number; x: number; y: number; szarpane?: number[] }) => {
  B.N.push({ od: q.od, doo: q.doo, el: (t) => <Klodka t={t} {...q} /> })
  B.dz('uderzenie', q.od + 0.1, 0.9)
  for (const a of q.szarpane ?? []) B.dz('klik', a, 0.6)
  for (let i = 0; i < 5; i++) B.dz('dotyk', lerp(q.ha, q.otw - 0.16, i / 4), 0.7)
  B.dz('kaseta', q.otw, 0.9)
}

/** Connection z rozwiniętą sekcją Wired (wartości przykładowe) */
const LISTA_WIRED = (proto: string): [string, 0 | 1, string?][] => [
  ['Networks', 0],
  ['Wired', 0],
  ['Wired IP Protocol', 1, proto],
  ['Wired IP Address', 1, '0.0.0.0'],
  ['Wired Subnet Mask', 1, '255.255.255.0'],
  ['Wired Gateway', 1, '0.0.0.0'],
  ['WLAN', 0],
  ['Bluetooth', 0],
]

// ───────────────────────── film ─────────────────────────

const siec = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED } = H
  const NET = LED(4)
  const F = H.z421 ? 1.12 : 1
  const XS = H.W / 2
  const EKR = H.EKR
  const ciemneD: St[] = ['g', null, null, null, null]
  const dom: StanEkranu = { e: 'home', stan: 'idle' }
  const info = (ip: string): StanEkranu => ({ e: 'info', ip, model: H.w })
  const SZER = (t: number, az: number, d = 116): Kl => ({ t, az, el: 5, d: d * F, cel: [XS, 26, 0], fov: 28 })

  // ═════ 1. Bębny kręcą się i stają: same zera ═════
  const s2 = S(2)
  const STOPY = [T(1, 'adresu') - 0.02, T(1, 'pokazuje') - 0.06, T(1, 'same') - 0.06, T(1, 'zera') + 0.04]
  const ALARM = STOPY[3] + 0.04
  const kW: Kl[] = [SZER(2.9, 10, 120), SZER(s2 - 0.2, 3)]
  // drugi koniec bębnów: z bliska od prawej, potem odjazd do kadru z drukarką
  const ref1 = lot(3.4, kW, { dryf: 0 })
  const DO_EKR: V3 = [EKR[0] + 1.6, EKR[1] + 0.8, EKR[2] - 3]
  const k1 = (M: Miejsce): Kl[] => [
    { t: 0, az: 34, el: 2, d: 30, cel: naLicu(M, 13, 0), fov: 30 },
    { t: 1.3, az: 22, el: 2, d: 44, cel: naLicu(M, 3, 0), fov: 30 },
    ...kW,
    { t: s2 + 0.5, az: -10, el: 5, d: 44, cel: DO_EKR, fov: 28 },
  ]
  const M1 = nad(H.W, ref1)
  const K1 = k1(M1)
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, K1)
    panel(d, ciemneD)
    d.pokaz(info('0.0.0.0'))
    d.etykiety({ wystaje: 1.2, druk: 'druk', ugiecie: 0.8 })
    moje(d).adres.ustaw(M1, STOPY.map((s, i) => krec(t, -2.2, s, -(4 + i) * N, ZERO)))
    return c
  }
  const ust1 = { cienR: 66, cienCel: [XS, 24, -10] as V3 }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno(ust1) } } })
  // czerwień wychodzi z ostatniego bębna (punkt liczony w kadrze sceny pod spodem)
  B.ujecie({ od: ALARM, krag: { p: naLicu(M1, 23.4), dl: 0.36 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: czerwono(ust1) } } })
  B.napis('brak sieci', T(1, 'nie') - 0.04, T(1, 'zamiast') + 0.1, { x: 285, y: 700 })
  B.dz('szum', 0.2, 0.5)
  for (const x of [0.25, 0.75, 1.25]) if (x < STOPY[0] - 0.25) B.dz('licznik', x, 0.5)
  STOPY.forEach((s, i) => {
    B.dz('licznik', s - 0.06, 0.7)
    B.dz(i === 3 ? 'uderzenie' : 'klik', s, i === 3 ? 1 : 0.8)
  })

  // ═════ 2. Adres na ekranie, zakładka Printer Info ═════
  const sD = S(3)
  const netD = T(3, 'sieci')
  const gas = T(3, 'nie')
  const czu = T(3, 'nie', 2)
  const sK = S(4)
  const ekr = T(2, 'ekranie')
  const TAP = T(2, 'informacjami') + 0.02
  const zer = T(2, 'same')
  const dos = T(2, 'dostała')
  const PI_Y = EKR[1] + 4.0 // zakładki u góry ekranu
  const k2a: Kl[] = [
    { t: s2 - 0.1, az: 22, el: 5, d: 60, cel: [EKR[0] + 1.4, EKR[1] + 0.6, EKR[2] - 3], fov: 28 },
    { t: ekr, az: 8, el: 4, d: 32, cel: [EKR[0], EKR[1], EKR[2]], fov: 27 },
    { t: TAP, az: -2, el: 3, d: 19, cel: [EKR[0] - 0.2, PI_Y - 1.2, EKR[2]], fov: 27 },
    { t: zer + 0.1, az: 8, el: 4, d: 21, cel: [EKR[0] + 3.9, EKR[1] + 1.2, EKR[2]], fov: 27 },
    { t: dos, az: 14, el: 4, d: 22, cel: [EKR[0] + 3.9, EKR[1] + 1.0, EKR[2]], fov: 27 },
    { t: sD - 0.1, az: 10, el: 4, d: 22, cel: [EKR[0] + 3.2, EKR[1] + 1.6, EKR[2]], fov: 27 },
  ]
  // mały licznik obok ekranu: cztery zera szarpią, ale nie ruszają
  const M2: Miejsce = { poz: [EKR[0] + 8.4, EKR[1] + 1.2, EKR[2] + 1.6], sk: 0.112, a: 0.16 }
  B.napis('zakładka Printer Info', T(2, 'zakładce') - 0.04, zer - 0.1, { x: 1590, y: 300, rozm: 54 })
  B.napis('drukarka nie dostała adresu', T(2, 'drukarka') - 0.02, sD - 0.1, { x: 1430, y: 880, rozm: 58 })
  B.dz('dotyk', TAP, 1)
  B.dz('wysun', zer - 0.06, 0.6)
  const SZ = [dos - 0.06, dos + 0.28, dos + 0.62]
  for (const x of SZ) B.dz('licznik', x + 0.1, 0.5)
  const weM2 = (t: number) => k(t, zer - 0.14, zer + 0.22, OUT) * (1 - k(t, sD - 0.12, sD + 0.12, IN))
  B.dz('szum', s2, 0.4)

  // ═════ 3. Dioda NETWORK: cyfra idzie wzdłuż diod i staje na piątej ═════
  const cyfraNad = (i: number): V3 => [LED(i)[0], LED(i)[1] + 2.3, LED(i)[2] + 0.9]
  const CYF = 0.17
  const licz = lerp(sD, netD, 0.28)
  const krokD = (netD + 0.1 - licz) / 5
  const doDiod: Kl[] = [
    { t: licz + 0.1, az: -14, el: 4, d: 17, cel: [LED(1)[0], 30.2, LED(1)[2] - 0.6], fov: 27 },
    { t: netD, az: 2, el: 3, d: 14.5, cel: [LED(3)[0] + 0.3, 30.4, LED(3)[2] - 0.6], fov: 27 },
    { t: gas + 0.2, az: 8, el: 3, d: 13.6, cel: [NET[0] - 0.5, 30.5, NET[2] - 0.6], fov: 27 },
    { t: czu, az: 14, el: 3, d: 13.8, cel: [NET[0] - 0.4, 30.5, NET[2] - 0.6], fov: 27 },
  ]

  // ═════ 4. Jednym lotem na tył: kabel z obu stron, inny kabel, inny port ═════
  const wci = T(4, 'wciśnij')
  const KL1 = T(4, 'drukarki') + 0.16
  const KL2 = T(4, 'router') + 0.12
  const spr = T(4, 'spróbuj')
  const inK = T(4, 'kabla') + 0.12 // drugi kabel wbity z obu stron
  const inP = T(4, 'portu') + 0.06 // i przełożony do innego portu
  const sC = S(5)
  const naKablu = (u: number): V3 => {
    const P: V3[] = [[LAN[0], 16, Z_TYLU - 5], ...DROGA_K(0), naRouterze(-5.4, 2.1, 13)]
    const c = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)), false, 'centripetal').getPointAt(clamp01(u))
    return [c.x, c.y + 1.5, c.z]
  }
  const doKabla: Kl[] = [
    { t: T(3, 'kabla') + 0.1, az: -66, el: 9, d: 96, cel: [-6, 17, -4], fov: 28 },
    { t: sK + 0.15, az: -138, el: 10, d: 64, cel: [-11, 16, -24], fov: 28 },
    { t: wci + 0.5, az: -160, el: 12, d: 92, cel: [-26, 11, -31], fov: 28 },
    { t: T(4, 'stron') + 0.1, az: -164, el: 12, d: 90, cel: [-26, 11, -31], fov: 28 },
    { t: KL1, az: -150, el: 8, d: 23, cel: [LAN[0] - 0.4, LAN[1] - 0.4, LAN[2] - 2], fov: 28 },
    { t: lerp(KL1, KL2, 0.5), az: -168, el: 16, d: 44, cel: naKablu(0.55), fov: 30 },
    { t: KL2, az: -192, el: 14, d: 34, cel: naRouterze(-1, 2.6, 8), fov: 28 },
    { t: spr + 0.1, az: -188, el: 14, d: 42, cel: naRouterze(1, 4, 6), fov: 28 },
    { t: inK - 0.2, az: -164, el: 13, d: 94, cel: [-27, 11, -31], fov: 28 },
    { t: inK + 0.04, az: -166, el: 13, d: 90, cel: [-28, 10.6, -31], fov: 28 },
    { t: inP, az: -194, el: 12, d: 36, cel: naRouterze(-1, 5.4, 4), fov: 28 },
    { t: sC + 0.3, az: -198, el: 11, d: 34, cel: naRouterze(-1, 5.6, 4), fov: 28 },
  ]
  const k2: Kl[] = [...k2a, ...doDiod, ...doKabla]
  const tloD = (t: number) => miesz(TLO, '#B9C4CC', k(t, gas - 0.06, gas + 0.2) * (1 - k(t, sK - 0.1, sK + 0.3)))
  const wys1 = (t: number) => 9 * k(t, T(4, 'kabel') - 0.1, T(4, 'kabel') + 0.3, OUT) * (1 - k(t, KL1 - 0.2, KL1, IN)) // luz przy drukarce
  const p2 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k2)
    const o = d.dod
    const zNowym = t > inK
    const led = t > KL2 && t < spr + 0.14
    panel(d, led || zNowym ? ['g', null, null, null, 'g'] : ciemneD)
    d.pokaz(t < TAP ? dom : info('0.0.0.0'))
    const w2 = weM2(t)
    if (w2 > 0.01) moje(d).adres.ustaw({ ...M2, sk: M2.sk * w2 }, BEBNY.map((_, i) => szarp(t - 0.03 * i, SZ)))
    // cyfra nad diodą: licznik idzie wzdłuż panelu i staje na piątej
    if (t > licz - 0.3 && t < T(3, 'kabla') + 0.25) {
      const we = k(t, licz - 0.02, licz + 0.22, OUT) * (1 - k(t, T(3, 'kabla') - 0.1, T(3, 'kabla') + 0.2, IN))
      let p = 0
      for (let i = 1; i < 5; i++) p += k(t, licz + i * krokD - 0.07, licz + i * krokD + 0.09, IO)
      const i0 = Math.min(3, Math.floor(p))
      const brk = krec(t, czu - 0.1, czu + 0.3, 5, 6) - 5
      moje(d).cyfra.ustaw({ poz: lerp3(cyfraNad(i0), cyfraNad(i0 + 1), p - i0), sk: CYF * we, a: 0.04 }, [1 + p + brk])
    }
    if (t > sK - 0.4) {
      d.zasilanie(1, ZAS_OGON)
      const swi = t > KL2 && t < spr + 0.05 ? k(t, KL2, KL2 + 0.36, (v) => v) : t > inK && t < inP - 0.5 ? 1 : t > inP ? 1 : 0
      o.pokazRouter(RT, RT_Y, swi)
      const kon = (w: number) => ({ poz: PORT(0), obrY: RT_Y, wys: w })
      const { sr, kable } = zlacza(d)
      if (t < spr + 0.9) {
        const a = wys1(t)
        const b = 8 * k(t, T(4, 'obu') - 0.1, T(4, 'stron') + 0.2, OUT) * (1 - k(t, KL2 - 0.18, KL2, IN))
        // niebieski wychodzi z obu stron i odjeżdża w górę
        const w = k(t, spr, spr + 0.3, OUT)
        const g = 60 * k(t, spr + 0.16, spr + 0.8, IN)
        o.lan(1 - (a + 7 * w) / 7, false, kon(b + 7 * w), DROGA_K(a + 7 * w))
        sr.lan.position.y += g
        kable.lan.m.position.y = g
        o.wtykRJ2.position.y += g
      }
      if (t > spr + 0.1) {
        // szary spada z góry i wbija się w te same gniazda, potem zmienia port
        const g = 46 * (1 - k(t, spr + 0.12, inK - 0.2, OUT))
        const w = 7 * (1 - k(t, inK - 0.16, inK, IN))
        const a0 = inP - 0.52
        const ja = 6 * k(t, a0, a0 + 0.16, OUT) * (1 - k(t, inP - 0.12, inP, IN))
        const prt = lerp3(PORT(0), PORT(2), k(t, a0 + 0.08, inP - 0.1, IO))
        drugiKabel(d, w, prt, Math.max(w, ja), g)
      }
      // diody przy gnieździe drukarki świecą, gdy jest połączenie
      sr.lanZ.visible = sr.lanY.visible = swi > 0.1
      // numer portu nad routerem
      if (t > inK + 0.1) {
        const we = k(t, inK + 0.1, inK + 0.34, OUT)
        const u = k(t, inP - 0.44, inP - 0.04, IO)
        moje(d).cyfra.ustaw({ poz: naRouterze(lerp(-5.4, 0, u), 8.3, 6), sk: 0.36 * we, a: RT_Y }, [1 + 2 * u - 0.05 * drga(t, inP, 7, 9)])
      }
    }
    return c
  }
  const ustK = (c: Kadr, t: number) => jasno({ ...cien(c), tlo: tloD(t), klucz: lerp3(PRAWE, [-30, 50, -46], zaTyl(c)), cienR: lerp(cien(c).cienR!, 50, zaTyl(c)), cienCel: lerp3(cien(c).cienCel!, [-26, 6, -32], zaTyl(c)) })
  B.ujecie({ od: s2 - 0.06, krag: { p: EKR, dl: 0.38 }, poza: (d, t) => { const c = p2(d, t); return { kadr: c, ust: ustK(c, t) } } })
  B.podpis('NETWORK', NET, netD - 0.12, gas - 0.12, 420, 190)
  B.podpis('nie świeci', NET, gas - 0.04, czu - 0.1, 420, 190)
  B.napis('nie czuje kabla', czu - 0.02, sK - 0.12, { x: 1480, y: 860 })
  B.napis('z obu stron', T(4, 'obu') - 0.04, T(4, 'gniazdo') - 0.08)
  B.podpis('drukarka', LAN, KL1 - 0.34, KL1 + 0.14, 420, 230)
  B.podpis('router', naRouterze(5, 3.9, 2), KL2 - 0.14, spr + 0.02, -330, -230)
  B.napis('inny kabel', T(4, 'innego') - 0.04, T(4, 'innego', 2) - 0.1)
  B.napis('inny port', T(4, 'innego', 2) - 0.02, sC - 0.06)
  B.dz('szum', sD, 0.4)
  for (let i = 0; i < 5; i++) B.dz('klik', licz + i * krokD, i === 4 ? 0.8 : 0.45)
  B.dz('lampka', gas, 0.7)
  B.dz('licznik', czu + 0.2, 0.6)
  B.dz('szum', sK - 0.2, 0.5)
  B.dz('wysun', T(4, 'kabel'), 0.6)
  B.dz('wtyczka', KL1, 1)
  B.dz('klik', KL1 + 0.02, 0.8)
  B.dz('szum', lerp(KL1, KL2, 0.5), 0.4)
  B.dz('wtyczka', KL2, 1)
  B.dz('klik', KL2 + 0.02, 0.8)
  B.dz('wysun', spr + 0.08, 0.7)
  B.dz('wtyczka', inK, 1)
  B.dz('klik', inK, 0.7)
  B.dz('wysun', inP - 0.46, 0.5)
  B.dz('licznik', inP - 0.2, 0.6)
  B.dz('wtyczka', inP, 0.9)

  // ═════ 5. NETWORK na czerwono: kabel jest, bębny szarpią, adresu nie ma ═════
  const czr = T(5, 'czerwono')
  const ZAL = T(5, 'świeci') - 0.04
  const kbl = T(5, 'kabel')
  const nod = T(5, 'nie')
  const DAL = T(5, 'wybierz') - 0.1
  const k5: Kl[] = [
    { t: sC - 0.1, az: 16, el: 4, d: 12, cel: [NET[0] - 1, 29.7, NET[2] - 0.6], fov: 27 },
    { t: ZAL + 0.1, az: 5, el: 4, d: 10, cel: [NET[0] - 0.7, 29.6, NET[2] - 0.6], fov: 27 },
    { t: czr + 0.1, az: 2, el: 4, d: 12, cel: [NET[0] - 1, 29.5, NET[2] - 0.6], fov: 27 },
    SZER(kbl + 0.06, -7, 118),
    SZER(nod + 0.5, -3, 115),
    SZER(DAL + 0.3, 3, 112),
  ]
  const M5 = nad(H.W, lot(nod, k5, { dryf: 0 }))
  const zGory = (m: Miejsce, t: number, a: number, b: number): Miejsce => ({ ...m, poz: [m.poz[0], m.poz[1] + 60 * (1 - k(t, a, b, OUT)), m.poz[2]] })
  const SZ5 = [T(5, 'sieć') - 0.06, nod + 0.04, nod + 0.42]
  const p5 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k5)
    panel(d, ['g', null, null, null, t > ZAL ? 'r' : null])
    d.pokaz(info('0.0.0.0'))
    d.etykiety({ wystaje: 1.2, druk: 'druk', ugiecie: 0.8 })
    if (t > czr + 0.1) moje(d).adres.ustaw(zGory(M5, t, czr + 0.1, kbl + 0.08), BEBNY.map((_, i) => szarp(t - 0.04 * i, SZ5)))
    return c
  }
  B.ujecie({ od: sC - 0.02, krag: { p: PORT(2), dl: 0.36 }, poza: (d, t) => { const c = p5(d, t); return { kadr: c, ust: jasno({ ...cien(c), tlo: '#B9C4CC' }) } } })
  B.ujecie({ od: ZAL, krag: { p: NET, dl: 0.4 }, poza: (d, t) => { const c = p5(d, t); const r = k(t, kbl - 0.4, kbl); return { kadr: c, ust: czerwono({ cienR: lerp(cien(c).cienR!, ust1.cienR, r), cienCel: lerp3(cien(c).cienCel!, ust1.cienCel, r) }) } } })
  B.napis('kabel jest', kbl - 0.02, T(5, 'ale') - 0.04, { x: 330, y: 700 })
  B.napis('sieć nie odpowiada', T(5, 'sieć') - 0.02, DAL - 0.02, { x: 1605, y: 700, rozm: 54 })
  B.dz('szum', sC, 0.4)
  B.dz('lampka', ZAL, 1)
  B.dz('uderzenie', ZAL + 0.26, 0.8)
  B.dz('szum', kbl - 0.3, 0.5)
  for (const x of SZ5) {
    B.dz('licznik', x + 0.08, 0.6)
    B.dz('prasa', x + 0.26, 0.5)
  }

  // ═════ 5b–7. Ekrany na wielkim bębnie; obok bębny adresu ═════
  const s6 = S(6)
  const s7 = S(7)
  const s8 = S(8)
  const YB = 60
  const naj = T(7, 'najpierw')
  const has = T(7, 'hasło')
  const KLO = T(7, 'tryb') - 0.1
  const kon = T(5, 'połączenie')
  const nets = T(5, 'sieci', 2)
  const res = T(5, 'reset')
  const TAK = T(5, 'sieci', 3) + 0.26
  const sta = T(6, 'stałego')
  const ust = T(6, 'ustaw')
  const pip = T(6, 'protokół')
  const per = T(6, 'stały') + 0.1
  const wpi = T(6, 'wpisz')
  const re2 = T(6, 'reset')
  const TAK2 = T(6, 'sieci', 2) + 0.3
  const ADR = ADRES.join('.')
  const p0 = wpi + 0.12
  const kr = (re2 - 0.42 - p0) / ADR.length
  const OP = ['All', 'Gleaning Only', 'RARP', 'BOOTP', 'DHCP', 'DHCP & BOOTP', 'Permanent']
  const tr = (t: number, a: number, i: number) => (t >= a && t < a + 0.36 ? i : undefined)
  const lista = (poz: [string, 0 | 1, string?][], A: [number, number][]) => (t: number): StanEkranu => ({ e: 'lista', karta: 1, nag: 'Connection', poz, traf: A.map(([a, i]) => tr(t, a, i)).find((x) => x !== undefined) })
  const wyb = (w: (t: number) => number, A: [number, number][]) => (t: number): StanEkranu => ({ e: 'wybor', karta: 1, nag: 'Connection', nazwa: 'Wired IP Protocol', op: OP, wyb: w(t), traf: A.map(([a, i]) => tr(t, a, i)).find((x) => x !== undefined) })
  // w trybie chronionym dotknięcia nic nie zmieniają
  const PROBY: [number, number][] = [[T(7, 'możesz'), 4], [T(7, 'nic') + 0.06, 2], [T(7, 'zmienić') + 0.1, 0]]
  const P: Sciana[] = [
    { od: 0, e: dom },
    { od: kon, e: lista(LISTA_SIEC, [[nets, 0], [res, 1]]) },
    { od: res + 0.44, e: (t) => ({ e: 'reset', traf: tr(t, TAK, 1) as 1 | undefined }) },
    { od: s6 + 0.02, e: lista(LISTA_WIRED('All'), [[ust + 0.04, 2]]) },
    { od: pip, e: wyb((t) => (t < per ? 0 : 6), [[per, 6]]) },
    { od: wpi - 0.16, e: (t) => { const n = Math.max(0, Math.min(ADR.length, Math.floor((t - p0) / kr) + 1)); const w = (t - p0) / kr - n + 1; return { e: 'adres', nazwa: 'Wired IP Address', v: t < p0 ? '' : ADR.slice(0, n), traf: t > re2 - 0.36 && t < re2 - 0.1 ? '✓' : t >= p0 && n <= ADR.length && w < 0.7 && t < p0 + kr * ADR.length ? ADR[n - 1] : undefined } } },
    { od: re2 + 0.02, e: (t) => ({ e: 'reset', traf: tr(t, TAK2, 1) as 1 | undefined }) },
    { od: s7 - 0.12, e: wyb(() => 6, PROBY) },
  ]
  const XE = (t: number) => lerp(0, -15.5, k(t, s6 - 0.3, s6 + 0.4, IO))
  const kM: Kl[] = [
    { t: DAL, az: 9, el: 1, d: 66, cel: [0, YB + 1.4, 0], fov: 28 },
    { t: lerp(DAL, s6, 0.6), az: -5, el: 1, d: 63, cel: [0, YB + 1.4, 0], fov: 28 },
    { t: s6 + 0.5, az: -3, el: 1, d: 66, cel: [0, YB + 1.4, 0], fov: 28 },
    { t: re2, az: 4, el: 1, d: 64, cel: [0, YB + 1.4, 0], fov: 28 },
    { t: s7 + 0.4, az: -2, el: 1, d: 65, cel: [0, YB + 1.4, 0], fov: 28 },
    { t: s8 + 0.2, az: 4, el: 1, d: 63, cel: [0, YB + 1.4, 0], fov: 28 },
  ]
  // który człon adresu jest już wpisany do końca
  const CZL = ADRES.map((_, i) => p0 + kr * (ADRES.slice(0, i + 1).join('.').length - 0.4))
  const pust = { podloga: false, klucz: [-14, 84, 44] as V3, cienCel: [0, YB, 0] as V3, cienR: 34 }
  const pM = (d: Drukarka, t: number) => {
    bebenEkranow(d, t, P, XE(t), YB)
    const we = k(t, s6 - 0.1, s6 + 0.5, OUT)
    const wy = k(t, KLO - 0.32, KLO + 0.02, IN)
    if (we > 0 && wy < 1) moje(d).adres.ustaw({ poz: [lerp(44, 7.4, we) + 40 * wy, YB + 1.2, 1], sk: 0.4, a: -0.04 }, CZL.map((s, i) => krec(t, s6 - 0.2, sta + 0.1 + i * 0.1, -N, KRESKA) + krec(t, s - 0.34, s + 0.02, 0, N + CEL - KRESKA) + szarp(t - 0.04 * i, PROBY.map(([a]) => a + 0.04))))
    return { kadr: lot(t, kM, { dryf: 0.5 }), ust: jasno(pust) }
  }
  B.ujecie({ od: DAL, krag: { p: EKR, dl: 0.38 }, poza: pM })
  B.ujecie({ od: KLO + 0.06, krag: { p: [10, YB, 0], dl: 0.42 }, poza: (d, t) => ({ kadr: pM(d, t).kadr, ust: zalane(ZOLTE, pust) }) })
  B.sciezka([['Connection', kon - 0.04], ['Networks', nets - 0.06], ['Reset Network', res - 0.06]], s6 - 0.1)
  B.napis('stały adres', sta - 0.04, ust - 0.06, { x: 1270 })
  B.napis('Wired IP Protocol: Permanent', pip - 0.02, wpi - 0.16, { x: 1270, rozm: 54 })
  B.napis('wpisz adres', wpi - 0.02, T(6, 'znowu') - 0.06, { x: 1270 })
  B.napis('jeszcze raz Reset Network', T(6, 'znowu'), s7 - 0.16, { x: 1270, rozm: 54 })
  B.napis('zmiany zablokowane', T(7, 'zmienić') - 0.06, KLO - 0.06, { x: 1270 })
  B.dz('szum', DAL + 0.06, 0.5)
  for (const q of P.slice(1)) {
    B.dz('wysun', q.od + 0.1, 0.4)
    B.dz('licznik', q.od + 0.3, 0.5)
  }
  for (const x of [nets, res, TAK, ust + 0.04, per, re2 - 0.36, TAK2, ...PROBY.map(([a]) => a)]) B.dz('dotyk', x, 0.9)
  for (const [a] of PROBY) B.dz('prasa', a + 0.3, 0.4)
  for (let i = 0; i < ADR.length; i += 1) B.dz('klik', p0 + i * kr, 0.28)
  CZL.forEach((s) => B.dz('licznik', s - 0.02, 0.6))
  B.dz('licznik', sta + 0.2, 0.6)
  trybChroniony(B, { od: KLO, ha: naj + 0.1, otw: has + 0.2, doo: s8 + 0.04, x: 1330, y: 600, szarpane: [T(7, 'chroniony') + 0.36] })
  B.napis('tryb chroniony', T(7, 'tryb') - 0.02, naj - 0.1, { x: 1330, y: 150 })
  B.napis('najpierw hasło', naj - 0.02, s8 - 0.02, { x: 1330, y: 150 })

  // ═════ 8–9. Zielono: adres wchodzi na bębny; dalej same zera → karta sieciowa ═════
  const swi = T(8, 'świeci') - 0.02
  const adr = T(8, 'adres')
  const got = T(8, 'gotowe')
  const dal = T(9, 'dalej')
  const kar = T(9, 'karta')
  const zgl = T(9, 'zgłoś')
  const STOP8 = [adr - 0.3, adr - 0.06, adr + 0.18, adr + 0.42]
  const ZER9 = [T(9, 'same') - 0.06, T(9, 'same') + 0.08, T(9, 'zera') + 0.02, T(9, 'zera') + 0.16]
  const k8: Kl[] = [
    { t: s8 - 0.1, az: 14, el: 4, d: 13, cel: [NET[0] - 1, 29.8, NET[2] - 0.6], fov: 27 },
    { t: swi + 0.3, az: 4, el: 4, d: 10.6, cel: [NET[0] - 0.8, 29.6, NET[2] - 0.6], fov: 27 },
    SZER(STOP8[0] - 0.02, 9, 118),
    SZER(got, 5, 115),
    SZER(ZER9[3] + 0.1, -4, 111),
    { t: kar + 0.1, az: -90, el: 9, d: 76, cel: [-9, 17, -12], fov: 28 },
    { t: T(9, 'sieciowa') + 0.36, az: -148, el: 9, d: 30, cel: [LAN[0] - 0.5, LAN[1] - 0.4, LAN[2] - 1.2], fov: 28 },
    { t: zgl + 0.3, az: -156, el: 8, d: 26, cel: [LAN[0] - 0.7, LAN[1] - 0.2, LAN[2] - 1.2], fov: 28 },
  ]
  const M8 = nad(H.W, lot(got, k8, { dryf: 0 }))
  const p8 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k8)
    const zle = t > ZER9[3]
    panel(d, ['g', null, null, null, t < swi ? null : zle ? null : 'g'])
    d.pokaz(info(t > STOP8[3] && t < ZER9[0] ? ADR : '0.0.0.0'))
    const p = bieg(t, got, got + 0.7, 13)
    d.etykiety({ posuw: p, wystaje: Math.min(10.4, -0.2 + p), druk: 'druk', ugiecie: 0.85 })
    if (t > swi + 0.3 && t < kar + 0.3) moje(d).adres.ustaw(zGory(M8, t, swi + 0.3, STOP8[0] - 0.04), STOP8.map((s, i) => krec(t, swi + 0.2, s, 0, 2 * N + CEL) + krec(t, ZER9[0] - 0.4 + 0.08 * i, ZER9[i], 0, N - CEL)))
    // z tyłu: kabel w gnieździe, ale diody przy gnieździe nie świecą
    if (t > kar - 0.2) {
      d.zasilanie(1, ZAS_OGON)
      d.dod.lan(1, false, { poz: PORT(2), obrY: RT_Y }, DROGA_K(0))
      d.dod.pokazRouter(RT, RT_Y, 1)
    }
    return c
  }
  const sz = { cienR: ust1.cienR, cienCel: ust1.cienCel }
  B.ujecie({ od: s8 - 0.04, krag: { p: [10, YB, 0], dl: 0.36 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: swi + 0.06, krag: { p: NET, dl: 0.4 }, poza: (d, t) => { const c = p8(d, t); const r = k(t, STOP8[0] - 0.5, STOP8[0]); return { kadr: c, ust: zalane(ZIEL, { cienR: lerp(cien(c).cienR!, sz.cienR, r), cienCel: lerp3(cien(c).cienCel!, sz.cienCel, r) }) } } })
  B.ujecie({
    od: ZER9[3] + 0.02,
    krag: { p: naLicu(M8, 23.4), dl: 0.4 },
    poza: (d, t) => {
      const c = p8(d, t)
      moje(d).adres.cienie(false)
      const x = zaTyl(c)
      return { kadr: c, ust: czerwono({ klucz: lerp3(PRAWE, [-30, 44, -40], x), cienR: lerp(sz.cienR, 28, x), cienCel: lerp3(sz.cienCel, [-10, 15, -24], x) }) }
    },
  })
  B.napis('jest adres', adr - 0.02, got - 0.1, { x: 330, y: 700 })
  B.napis('gotowe', got - 0.02, dal - 0.04, { x: 1590, y: 700, rozm: 84 })
  B.podpis('karta sieciowa', LAN, T(9, 'sieciowa') + 0.12, zgl - 0.2, 470, -210)
  B.dz('lampka', swi, 1)
  B.dz('uderzenie', swi + 0.3, 0.7)
  B.dz('licznik', STOP8[0] - 0.4, 0.8)
  STOP8.forEach((s, i) => {
    B.dz('licznik', s - 0.04, 0.6)
    B.dz(i === 3 ? 'uderzenie' : 'klik', s, i === 3 ? 1 : 0.8)
  })
  B.dz('druk', got, 0.4, { dl: 0.7 })
  B.dz('licznik', ZER9[0] - 0.1, 0.8)
  ZER9.forEach((s, i) => B.dz(i === 3 ? 'uderzenie' : 'klik', s, i === 3 ? 1 : 0.7))
  B.dz('szum', kar - 0.1, 0.5)
  B.dz('lampka', kar, 0.5)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: LAN })
  return q
}

export const Zt411BrakSieci = utworzFilm('ZT411', siec)
export const Zt421BrakSieci = utworzFilm('ZT421', siec)
