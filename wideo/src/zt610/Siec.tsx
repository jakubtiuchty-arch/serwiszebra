import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, drga, impuls, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, czerwono, jasno, lerp3, lot, type Kl } from '../zt231/Film'
import { Klodka } from '../zt231/Siec'
import { Kabel } from '../zt231/dodatki'
import { plotno, prostokat, tekstura } from '../zt231/model'
import { EK_H, EK_W, type StanEkranu } from './ekrany'
import { EKR, EKR_Z, IX, IY, ZLACZA, naEkranie, naPanelu, type Drukarka } from './model'
import { ZIEL, ZOLTE, azK, cien, haslo, miesz, oknoSlowa, panel, scenaKoncowa, tylkoPustka, utworzFilm, zalane, type Budowa, type Koniec, type St } from './Zestaw'

// ZT610 i ZT620 bez sieci: w zakładce Printer Info stoi 0.0.0.0.
// Motyw: droga adresu. Adres to biała chorągiewka na kablu (jak etykieta na przewodzie); jedzie od routera do drukarki, a kamera leci z nią.
// Dopóki droga jest przerwana (luźna wtyczka, sieć nie działa), adres stoi, a na ekranie są zera. Ekrany menu to bramki na tej samej drodze:
// adres zatrzymuje się przed ekranem i przejeżdża za nim dopiero po właściwym dotknięciu (Wired, DHCP). Stały adres nie jedzie z routera:
// wpisany na klawiaturze ekranu zjeżdża z pola na kabel, a przepuszcza go Reset Network. Chorągiewka, kłódka i kabel przy ekranach są umowne.

const ADRES = '192.168.0.13'
const DOM: StanEkranu = { e: 'home', stan: 'idle' }
const SZARE = '#B9C4CC'
const ciemneD: St[] = ['g', null, null, null, null]
const siecD = (x: St): St[] => ['g', null, null, null, x]

// ───────────────────────── router, dwa kable i chorągiewka z adresem ─────────────────────────

const LAN: V3 = ZLACZA.lan
const RT: V3 = [-52, 0, -29]
const RT_Y = 2.62
const vR: V3 = [Math.sin(RT_Y), 0, Math.cos(RT_Y)]
const naRouterze = (x: number, y: number, z: number): V3 => [RT[0] + x * Math.cos(RT_Y) + z * Math.sin(RT_Y), y, RT[2] - x * Math.sin(RT_Y) + z * Math.cos(RT_Y)]
/** środek gniazda 1 routera (tak samo liczy d.dod.gniazdoRoutera) */
const PORT = naRouterze(-5.4, 2.1, 6.1)
/** kabel zasilania wpięty na stałe: schodzi na podłogę i odchodzi do tyłu, z dala od kabla sieciowego */
const ZAS_OGON: V3[] = [[-5.6, 0.6, LAN[2] - 13], [-3, 0.45, LAN[2] - 30], [2, 0.45, LAN[2] - 80]]
/** lico tabliczki z adresem przed osią kabla (cm) */
const Z_FL = 1.1
const NIEB = 0
const SZARY_K = 1

/** środek trasy kabla: łagodny łuk od gniazda drukarki do routera na podłodze */
const TRASA = (druk: number): V3[] => [[LAN[0] - 3.4, 25 - 0.15 * druk, LAN[2] - 13.2 - 0.7 * druk], [LAN[0] - 14, 16.8, LAN[2] - 19.5 - 0.3 * druk], [LAN[0] - 26.5, 7.6, LAN[2] - 18.5]]
const qR = (l: number): V3 => [PORT[0] + vR[0] * l, PORT[1], PORT[2] + vR[2] * l]
/** wtyczka przy drukarce wysunięta o druk cm: trochę niżej od gniazda i pochylona pod ciężarem kabla */
const wtykD = (druk: number) => {
  const th = -0.05 * Math.min(1, druk / 2) * Math.min(druk, 6)
  const p: V3 = [LAN[0], LAN[1] - 0.24 * druk, LAN[2] - 0.1 - druk]
  return { p, th, q: (l: number): V3 => [p[0], p[1] + Math.sin(th) * l, p[2] - Math.cos(th) * l] }
}

type Moje = {
  wd: THREE.Group[]
  wr: THREE.Group[]
  kab: Kabel[]
  flaga: THREE.Group
  tor: Kabel
  /** krzywa ułożonego kabla: od drukarki do routera */
  kr?: THREE.CatmullRomCurve3
}
const MOJE = new WeakMap<Drukarka, Moje>()
const moje = (d: Drukarka): Moje => {
  let m = MOJE.get(d)
  if (m) return m
  const osl = ['#3C86D6', '#5F6B75'].map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.45, clearcoat: 0.1 }))
  // cztery wtyczki RJ45: klony z dodatków, osłonka w kolorze kabla
  const klon = (mat: THREE.Material) => {
    const w = d.dod.wtykRJ2.clone()
    w.traverse((x) => {
      const s = x as THREE.Mesh
      const c = (s.material as THREE.MeshStandardMaterial | undefined)?.color
      if (s.isMesh && c && !(s.material as THREE.Material).transparent && c.b > c.r + 0.15) s.material = mat
    })
    d.g.add(w)
    return w
  }
  const wd = osl.map(klon)
  const wr = osl.map(klon)
  const kab = osl.map((x) => new Kabel(0.32, x, 150, 16))
  const tor = new Kabel(0.42, osl[SZARY_K], 60, 18) // ten sam szary kabel, który wszedł na miejsce niebieskiego
  // chorągiewka: biała tabliczka z adresem przypięta do kabla od strony kamery (kabel przechodzi za nią)
  const flaga = new THREE.Group()
  const papier = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.55, emissive: '#FFFFFF', emissiveIntensity: 0.25 })
  const [W, H] = [11.8, 3.5]
  const ks = new THREE.Shape(prostokat(-W / 2, -H / 2, W / 2, H / 2, 0.55).map(([x, y]) => new THREE.Vector2(x, y)))
  const ark = new THREE.Mesh(new THREE.ExtrudeGeometry(ks, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelOffset: -0.05, bevelSegments: 2, curveSegments: 10 }), papier)
  ark.position.z = Z_FL - 0.35
  ark.castShadow = ark.receiveShadow = true
  flaga.add(ark)
  {
    const PX = 100
    const kn = plotno(W * PX, H * PX)
    const c = kn.getContext('2d')!
    c.fillStyle = TUSZ
    c.textAlign = 'center'
    c.textBaseline = 'alphabetic'
    c.font = `800 ${1.84 * PX}px InterHC, Inter, Arial, sans-serif`
    c.letterSpacing = `${-0.02 * PX}px`
    c.fillText(ADRES, (W * PX) / 2, (H * PX) / 2 + 0.67 * PX)
    const t = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tekstura(kn), transparent: true, toneMapped: false }))
    t.position.z = Z_FL + 0.03
    flaga.add(t)
  }
  d.g.add(...kab.map((x) => x.m), tor.m, flaga)
  const schowaj = () => {
    for (const x of [...wd, ...wr, ...kab.map((q) => q.m), tor.m, flaga]) x.visible = false
    flaga.scale.setScalar(1)
    flaga.rotation.set(0, 0, 0)
    m!.kr = undefined
  }
  m = { wd, wr, kab, flaga, tor }
  schowaj()
  d.poZeruj.push(schowaj)
  MOJE.set(d, m)
  return m
}
/** kabel nr (niebieski albo szary) od drukarki do routera; druk, wys = ile cm wtyczka wystaje z gniazda, up = kabel uniesiony nad scenę */
const kabel = (d: Drukarka, nr: number, druk: number, wys: number, up = 0) => {
  const m = moje(d)
  const { p, th, q } = wtykD(druk)
  const g = (v: V3): V3 => [v[0], v[1] + up, v[2]]
  m.wd[nr].visible = m.wr[nr].visible = true
  m.wd[nr].position.set(...g(p))
  m.wd[nr].rotation.set(th, Math.PI, Math.PI / 2)
  m.wr[nr].position.set(...g(qR(wys)))
  m.wr[nr].rotation.set(0, RT_Y, 0)
  m.kr = m.kab[nr].ustaw([q(3.1), q(4.4), q(7), ...TRASA(druk), qR(wys + 8.5), qR(wys + 5), qR(wys + 3.1)].map(g))
}
/** punkt na trasie wpiętego kabla: 0 = drukarka, 1 = router */
const naKablu = (u: number): V3 => {
  const c = new THREE.CatmullRomCurve3([wtykD(0).q(3.1), wtykD(0).q(7), ...TRASA(0), qR(8.5), qR(3.1)].map((p) => new THREE.Vector3(...p)), false, 'centripetal').getPointAt(clamp01(u))
  return [c.x, c.y, c.z]
}
/** chorągiewka z adresem na kablu: s = droga od routera (cm), przodem do kamery; za końcem kabla wchodzi razem z nim w gniazdo */
const flaga = (d: Drukarka, c: Kadr, s: number, o: { sk?: number; pochyl?: number } = {}) => {
  const m = moje(d)
  if (!m.kr) return
  const { sk = 1, pochyl = 0 } = o
  const L = m.kr.getLength()
  const p = m.kr.getPointAt(clamp01(1 - s / L))
  const reszta = L - s // ile brakuje do wtyczki przy drukarce
  const f = m.flaga
  f.visible = sk > 0.01
  f.position.copy(p)
  if (reszta < 0) f.position.z += Math.min(-reszta, 5)
  // tabliczka stoi 5 cm bliżej kamery na tym samym promieniu: kabel nigdy nie zasłania cyfr
  f.position.lerp(new THREE.Vector3(...c.poz), 5 / f.position.distanceTo(new THREE.Vector3(...c.poz)))
  f.rotation.set(0, Math.atan2(c.poz[0] - p.x, c.poz[2] - p.z), pochyl)
  f.scale.setScalar(Math.max(0.01, sk))
}
/** długość drogi (cm) kabla wpiętego / z luźną wtyczką */
const dlug = (druk: number, wys = 0) => {
  const { q } = wtykD(druk)
  return new THREE.CatmullRomCurve3([q(3.1), q(4.4), q(7), ...TRASA(druk), qR(wys + 8.5), qR(wys + 5), qR(wys + 3.1)].map((p) => new THREE.Vector3(...p)), false, 'centripetal').getLength()
}
/** adres próbuje ruszyć i odbija się od przerwy (cm, ujemne = cofnięcie) */
const proba = (t: number, A: number[]) => A.reduce((s, a) => s - 3.2 * impuls(t, a, 0.2) - 0.7 * Math.abs(drga(t, a + 0.2, 5, 9)), 0)

/** 0 z przodu, 1 z tyłu drukarki: światło przechodzi razem z kamerą */
const zaTyl = (c: Kadr) => k(c.poz[2], 34, -34)
const swiatlo = (c: Kadr) => {
  const x = zaTyl(c)
  const q = cien(c)
  const a = azK(c) + (1 - x) * 0.71 // z przodu światło z prawej góry (jak w kadrach serii), z boku i z tyłu idzie za kamerą
  return { ...q, klucz: [40 * Math.sin(a), 46, 40 * Math.cos(a)] as V3, cienR: lerp(q.cienR!, 48, x), cienCel: lerp3(q.cienCel!, [-24, 10, -30], x) }
}

// ───────────────────────── znaki 2D ─────────────────────────

/** ramka wokół prostokąta na ekranie: rogi w 3D rzutowane na kadr, zapas w px */
const Ramka: React.FC<{ kadr: Kadr; a: V3; b: V3; kol: string; zap?: number; moc?: number; sk?: number; gr?: number }> = ({ kadr, a, b, kol, zap = 12, moc = 1, sk = 1, gr = 9 }) => {
  const [x0, y0] = naEkran(kadr, a)
  const [x1, y1] = naEkran(kadr, b)
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2]
  const w = (Math.abs(x1 - x0) + 2 * zap) * sk
  const h = (Math.abs(y1 - y0) + 2 * zap) * sk
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: moc }}>
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={16} fill="none" stroke="#FFFFFF" strokeWidth={gr + 7} />
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={16} fill="none" stroke={kol} strokeWidth={gr} />
    </svg>
  )
}

// ───────────────────────── bramki: ekrany menu na drodze adresu ─────────────────────────

const YP = 60
const SKP = 1.12 // ekran 13,4 × 23,7 cm
const KROK = 40
const POL_E = 6 * SKP
/** kabel biegnie za ekranami w połowie ich wysokości */
const Y_TOR = YP - 0.4
const Z_TOR = -2.4
/** chorągiewka stoi tuż przed bramką nr */
const STOP_B = (nr: number) => nr * KROK - POL_E - 5.9 - 0.9
/** punkt (u, v) ekranu w bramce nr */
const naBramce = (nr: number, u: number, v: number): V3 => [nr * KROK + (u / EK_W - 0.5) * 12 * SKP, YP + ((0.5 - v / EK_H) * 12 * SKP * EK_H) / EK_W, 0.1]
type Bramka = { nr: number; e: StanEkranu | ((t: number) => StanEkranu) }
const bramki = (d: Drukarka, t: number, c: Kadr, P: Bramka[]) => {
  tylkoPustka(d)
  const m = moje(d)
  const sr = c.cel[0]
  m.tor.ustaw([-80, -40, -12, 12, 40, 80].map((x) => [sr + x, Y_TOR, Z_TOR] as V3))
  for (const p of P) {
    const x = p.nr * KROK
    if (Math.abs(x - sr) > 44) continue
    d.plansza(p.nr % 7, typeof p.e === 'function' ? p.e(t) : p.e, [x, YP, 0], [0, 0, 0], SKP)
  }
}
/** chorągiewka przy bramkach: domyślnie na kablu */
const naTorze = (d: Drukarka, x: number, pochyl = 0, y = Y_TOR, z = Z_TOR, sk = 1) => {
  const f = moje(d).flaga
  f.visible = true
  f.position.set(x, y, z)
  f.rotation.set(0, 0, pochyl)
  f.scale.setScalar(sk)
}
const pustka = (c: Kadr) => ({ podloga: false, klucz: [-14, 74, 44] as V3, kluczSila: 1.9, cienCel: [c.cel[0], YP, 0] as V3, cienR: 34 })
/** ślad dotknięcia na szkle: kółko, które się rozchodzi */
const Dotyk: React.FC<{ kadr: Kadr; p: V3; x: number; kol?: string }> = ({ kadr, p, x, kol = TUSZ }) => {
  const [cx, cy] = naEkran(kadr, p)
  const r = lerp(16, 58, k(x, 0, 1, OUT))
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(x, 0, 0.1) * (1 - k(x, 0.55, 1)) }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#FFFFFF" strokeWidth={15} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={kol} strokeWidth={7} />
    </svg>
  )
}

const LISTA_0: [string, 0 | 1, string?][] = [['Networks', 0], ['Wired', 0], ['WLAN', 0], ['Bluetooth', 0]]
const LISTA_W = (proto: string): [string, 0 | 1, string?][] => [
  ['Networks', 0],
  ['Wired', 0],
  ['Wired IP Protocol', 1, proto],
  ['Wired IP Address', 1, '0.0.0.0'],
  ['Wired Subnet Mask', 1, '255.255.255.0'],
  ['Wired Gateway', 1, '0.0.0.0'],
  ['WLAN', 0],
  ['Bluetooth', 0],
]
const OP = ['All', 'Gleaning Only', 'RARP', 'BOOTP', 'DHCP', 'DHCP & BOOTP', 'Permanent']
const [I_DHCP, I_PERM] = [4, 6]

// ───────────────────────── film ─────────────────────────

const siec = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  // ZT620 jest szersza w prawo: kadry ogólne z większej odległości i z celem na środku bryły; złącza i panel stoją w tym samym miejscu
  const F = H.z620 ? 1.13 : 1
  const P = H.W / 2
  const NET = H.LED(4)
  const INFO = (ip: string): StanEkranu => ({ e: 'info', ip, model: H.w })
  const ZERA = INFO('0.0.0.0')
  const JEST = INFO(ADRES)
  const EK = (dx: number, dy: number): V3 => naPanelu(EKR.x + dx, EKR.y + dy, EKR_Z)
  const SZER = (t: number, az: number, d = 118, cy = 24.5): Kl => ({ t, az, el: 6, d: d * F, cel: [P, cy, 0], fov: 28 })
  const ST_FL = 11.5 // tabliczka staje tyle cm przed wtyczką, żeby było widać przerwę
  const LUZ = 5.6 // o tyle wtyczka wystaje z gniazda, gdy droga jest przerwana
  const L_LUZ = dlug(LUZ)
  const L_CALA = dlug(0)
  /** drukarka z tyłu: kabel zasilania na miejscu, router z jedną diodą zasilania (albo wszystkimi, gdy jest połączenie) */
  const tyl = (d: Drukarka, led: number) => {
    d.zasilanie(1, ZAS_OGON)
    d.dod.pokazRouter(RT, RT_Y, led)
  }
  const tr = (t: number, a: number, dl = 0.34) => t >= a && t < a + dl

  // ═════ 1. Adres jedzie kablem od routera i staje przed drukarką: wtyczka jest luźna. Z przodu same zera ═════
  const STOP = 1.3
  const ALARM = T(1, 'same') - 0.06
  const s2 = S(2)
  const POZA = s2 + 0.28 // koniec wielkiego słowa
  const zak = T(2, 'zakładce')
  const TAB = T(2, 'informacjami') - 0.1 // dotknięcie zakładki Printer Info
  const zer = T(2, 'same')
  const druk2 = T(2, 'drukarka')
  const s3 = S(3)
  const k1: Kl[] = [
    { t: 0, az: -204, el: 11, d: 46, cel: [-41, 6.5, -39], fov: 28 },
    { t: 0.75, az: -186, el: 10, d: 47, cel: [-24, 13.5, -41], fov: 28 },
    { t: STOP + 0.05, az: -146, el: 8, d: 50, cel: [-11, 24, -33], fov: 28 },
    { t: 2.05, az: -122, el: 7, d: 52, cel: [-9, 25.4, -31], fov: 28 },
    { t: 2.8, az: -70, el: 7, d: 90, cel: [-3, 25, -6], fov: 28 },
    SZER(3.7, -9, 120),
    SZER(POZA - 0.04, -3, 117),
    { t: s2 + 0.9, az: 6, el: 4, d: 30, cel: EK(1.6, 0.9), fov: 27 },
    { t: TAB, az: 1, el: 3, d: 23.5, cel: EK(1.9, 1.4), fov: 27 },
    { t: zer + 0.2, az: -4, el: 3, d: 21, cel: EK(1.9, 1.5), fov: 27 },
    { t: druk2 - 0.12, az: -8, el: 3, d: 21, cel: EK(1.6, 1.4), fov: 27 },
    { t: druk2 + 0.62, az: -84, el: 9, d: 96, cel: [-12, 20, -16], fov: 28 },
    { t: T(2, 'adresu') + 0.1, az: -124, el: 9, d: 60, cel: [-12, 23, -31], fov: 28 },
    { t: s3 + 0.4, az: -132, el: 9, d: 54, cel: [-11, 23.6, -31], fov: 28 },
  ]
  const slZera = haslo({ tx: '0.0.0.0', ref: lot(4.9, k1, { dryf: 0 }), szer: 0.62 })
  const PROBY = [T(2, 'nie') - 0.02, T(2, 'dostała') + 0.1, T(2, 'adresu') + 0.12]
  /** droga = router i kabel z tyłu; w czerwonym kadrze ich nie ma (zmiana pod pełnym kołem) */
  const p1 = (d: Drukarka, t: number, droga: boolean, e: StanEkranu): Kadr => {
    const c = lot(t, k1, { ped: true })
    panel(d, ciemneD)
    d.pokaz(e)
    d.etykiety({ wystaje: 0.6, druk: 'druk', ugiecie: 0.8 })
    if (droga) {
      tyl(d, 0.25)
      kabel(d, NIEB, LUZ + 0.35 * drga(t, STOP, 5, 5), 0)
      const x = clamp01((t + 0.35) / (STOP + 0.35))
      const s = t < 3 ? lerp(5, L_LUZ - ST_FL, 0.72 * x + 0.28 * x * x) - (t > STOP ? 3.4 * Math.abs(drga(t, STOP, 2.4, 4.2)) : 0) : L_LUZ - ST_FL + proba(t, PROBY)
      flaga(d, c, s, { pochyl: t < STOP ? 0.09 * k(t, -0.3, 0.2) : 0.16 * drga(t, STOP, 3.2, 4.5) + PROBY.reduce((q, a) => q + 0.08 * drga(t, a + 0.18, 5, 7), 0) })
    }
    slZera(d, c, oknoSlowa(t, ALARM + 0.3, POZA), '#FFFFFF', { dy: -0.9 * (1 - k(t, ALARM + 0.3, ALARM + 0.56, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t, true, DOM); return { kadr: c, ust: jasno(swiatlo(c)) } } })
  B.ujecie({ od: ALARM, krag: { p: H.EKR, dl: 0.36 }, poza: (d, t) => { const c = p1(d, t, false, ZERA); return { kadr: c, ust: czerwono(cien(c)) } } })
  B.napis('brak sieci', T(1, 'nie') - 0.02, T(1, 'zamiast') + 0.18)
  B.dz('szum', 0.12, 0.6)
  B.dz('klik', STOP, 0.9)
  B.dz('uderzenie', STOP, 0.6)
  B.dz('szum', 2.5, 0.5)
  B.dz('lampka', ALARM, 0.8)
  B.dz('uderzenie', ALARM + 0.3, 1)

  // ═════ 2. Zakładka Printer Info, w niej same zera; potem droga, na której adres utknął ═════
  B.ujecie({ od: POZA - 0.06, krag: { p: H.EKR, dl: 0.4 }, poza: (d, t) => { const c = p1(d, t, true, t < TAB + 0.05 ? DOM : ZERA); return { kadr: c, ust: jasno(swiatlo(c)) } } })
  const wT: [V3, V3] = [naEkranie(240, 82), naEkranie(480, 158)]
  const wA: [V3, V3] = [naEkranie(24, 288), naEkranie(456, 382)]
  const ZJ = zer - 0.42 // ramka zjeżdża z zakładki na adres
  B.N.push({
    od: zak - 0.3,
    doo: druk2 + 0.04,
    el: (t, kadr) => {
      const x = k(t, ZJ, ZJ + 0.34, IOQ)
      const we = k(t, zak - 0.3, zak - 0.1, OUT)
      return <Ramka kadr={kadr} a={lerp3(wT[0], wA[0], x)} b={lerp3(wT[1], wA[1], x)} kol={miesz(TUSZ, CZERW, x)} moc={we * (1 - k(t, druk2 - 0.12, druk2 + 0.04))} sk={lerp(1.2, 1, we) + 0.04 * impuls(t, zer, 0.3) + 0.04 * impuls(t, T(2, 'zera'), 0.3)} gr={9} zap={5} />
    },
  })
  B.N.push({ od: TAB, doo: TAB + 0.5, el: (t, kadr) => <Dotyk kadr={kadr} p={naEkranie(360, 120)} x={(t - TAB) / 0.5} /> })
  B.podpis('Printer Info', naEkranie(478, 120), zak - 0.1, ZJ - 0.02, 420, -40)
  B.podpis('brak adresu', naEkranie(458, 335), ZJ + 0.3, druk2 - 0.1, 420, 110)
  B.napis('drukarka nie dostała adresu', T(2, 'nie') + 0.04, s3 - 0.1)
  B.dz('szum', POZA, 0.45)
  B.dz('klik', zak - 0.1, 0.5)
  B.dz('dotyk', TAB, 0.9)
  B.dz('klik', ZJ + 0.3, 0.7)
  B.dz('szum', druk2 + 0.15, 0.5)
  for (const a of PROBY) B.dz('klik', a + 0.2, 0.6)

  // ═════ 3. Dioda NETWORK. Cisza w muzyce ok. 12,5–15,5 s: dioda nie świeci, kamera powoli idzie do luźnej wtyczki ═════
  const netD = T(3, 'sieci')
  const gas = T(3, 'nie')
  const nwi = T(3, 'nie', 2)
  const s4 = S(4)
  const k3: Kl[] = [
    { t: s3 - 0.05, az: -14, el: 4, d: 27, cel: naPanelu(-8.6, 29.2, EKR_Z), fov: 27 },
    { t: netD + 0.1, az: 2, el: 3, d: 17, cel: naPanelu(-4.6, 30.0, EKR_Z), fov: 27 },
    { t: nwi - 0.62, az: 6, el: 3, d: 15, cel: naPanelu(-4.5, 30.1, EKR_Z), fov: 27 },
    { t: nwi + 0.1, az: -62, el: 7, d: 60, cel: [-9, 30, 0], fov: 28 },
    { t: T(3, 'kabla') + 0.3, az: -114, el: 7, d: 54, cel: [-10.5, 25.6, -31], fov: 28 },
    { t: s4 + 0.4, az: -124, el: 7, d: 48, cel: [-10.8, 25.8, -31], fov: 28 },
  ]
  B.ujecie({
    od: s3 - 0.04,
    krag: { p: [LAN[0], LAN[1] - 1, LAN[2] - 6], dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k3)
      panel(d, ciemneD)
      d.pokaz(ZERA)
      tyl(d, 0.25)
      kabel(d, NIEB, LUZ, 0)
      flaga(d, c, L_LUZ - ST_FL)
      return { kadr: c, ust: jasno({ ...swiatlo(c), tlo: miesz(TLO, SZARE, k(t, gas - 0.3, gas)) }) }
    },
  })
  const ramkaD = (a: number, b: number, kol: string | ((t: number) => string)) =>
    B.N.push({ od: a, doo: b, el: (t, kadr) => <Ramka kadr={kadr} a={naPanelu(IX[4] - 0.62, IY + 0.5, EKR_Z)} b={naPanelu(IX[4] + 0.62, IY - 0.86, EKR_Z)} kol={typeof kol === 'string' ? kol : kol(t)} zap={6} moc={k(t, a, a + 0.12) * (1 - k(t, b - 0.12, b))} sk={lerp(1.35, 1, k(t, a, a + 0.22, OUT))} /> })
  const PODP = naPanelu(IX[4] + 0.68, IY - 0.18, EKR_Z)
  ramkaD(netD - 0.12, nwi - 0.42, TUSZ)
  B.podpis('NETWORK', PODP, netD - 0.08, gas - 0.1, 400, 150)
  B.podpis('nie świeci', PODP, gas - 0.04, nwi - 0.5, 400, 150)
  B.napis('drukarka nie widzi kabla', nwi - 0.02, s4 - 0.12)
  B.dz('szum', s3, 0.4)
  B.dz('klik', netD, 0.5)

  // ═════ 4. Mocne wejście 17,0 s: oba końce drogi. Klik w drukarce, przelot wzdłuż kabla, klik w routerze, inny kabel ═════
  const wci = T(4, 'wciśnij')
  const obu = T(4, 'obu')
  const KL1 = T(4, 'drukarki') + 0.14
  const KL2 = T(4, 'router') + 0.16
  const spr = T(4, 'spróbuj')
  const inK = T(4, 'kabla') + 0.12
  const s5 = S(5)
  const srK = naKablu(0.5)
  const k4: Kl[] = [
    { t: s4 - 0.05, az: -164, el: 12, d: 116 * F, cel: [-24 + P, 18, -26], fov: 28 },
    { t: obu + 0.5, az: -157, el: 11, d: 108 * F, cel: [-24 + P, 18, -26], fov: 28 },
    { t: KL1 - 0.05, az: -150, el: 9, d: 44, cel: [LAN[0] - 3, LAN[1] - 1.6, LAN[2] - 3], fov: 28 },
    { t: KL1 + 0.1, az: -152, el: 9, d: 43, cel: [LAN[0] - 3.4, LAN[1] - 1.8, LAN[2] - 3.4], fov: 28 },
    { t: lerp(KL1, KL2, 0.55), az: -170, el: 12, d: 46, cel: srK, fov: 28 },
    { t: KL2, az: -194, el: 13, d: 42, cel: naRouterze(-3, 3.2, 8), fov: 28 },
    { t: spr + 0.05, az: -192, el: 13, d: 46, cel: naRouterze(-3, 3.4, 8), fov: 28 },
    { t: inK - 0.28, az: -164, el: 12, d: 112 * F, cel: [-24 + P, 17.6, -27], fov: 28 },
    { t: s5 + 0.35, az: -160, el: 12, d: 104 * F, cel: [-24 + P, 17, -27], fov: 28 },
  ]
  const RUSZ = inK + 0.06 // adres rusza nowym kablem
  B.ujecie({
    od: s4,
    krag: { p: [LAN[0], LAN[1] - 1, LAN[2] - 6], dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k4)
      const led = (t > KL2 && t < spr + 0.1) || t > inK
      panel(d, siecD(led ? 'g' : null))
      d.pokaz(ZERA)
      tyl(d, led ? 0.25 + k(t, t > inK ? inK : KL2, (t > inK ? inK : KL2) + 0.3) : 0.25)
      const kiw = 0.9 * impuls(t, wci + 0.1, 0.34) + 0.9 * impuls(t, obu + 0.02, 0.34) // oba końce próbują wejść
      if (t < spr + 1.12) {
        const w = k(t, spr, spr + 0.28, OUT)
        const a = LUZ * (1 - k(t, KL1 - 0.17, KL1, IN)) - kiw * (t < KL1 - 0.2 ? 1 : 0) + 5.5 * w
        const b = 6 * (1 - k(t, KL2 - 0.17, KL2, IN)) - kiw * (t < KL2 - 0.2 ? 1 : 0) + 5.5 * w
        kabel(d, NIEB, a, b, 220 * k(t, spr + 0.14, spr + 1.12, IN))
      }
      if (t > spr + 0.1) {
        const w = 6 * (1 - k(t, inK - 0.16, inK, IN))
        kabel(d, SZARY_K, w, w, 52 * (1 - k(t, spr + 0.14, inK - 0.18, OUT)))
        if (t > RUSZ) flaga(d, c, lerp(-1, 13, k(t, RUSZ, s5 + 0.3, (x) => x)), { sk: k(t, RUSZ, RUSZ + 0.22, OUT), pochyl: 0.06 })
      }
      return { kadr: c, ust: jasno(swiatlo(c)) }
    },
  })
  const wtD: V3 = [LAN[0], LAN[1] - 0.6, LAN[2] - 6]
  B.podpis('drukarka', wtD, wci + 0.24, obu + 0.62, -300, 170)
  B.podpis('router', naRouterze(3, 3.9, 2), obu - 0.02, obu + 0.62, 90, -260)
  B.napis('wciśnij, aż kliknie', KL1 - 0.42, KL2 + 0.3)
  B.napis('inny kabel', T(4, 'innego') - 0.05, s5 - 0.08)
  B.dz('uderzenie', s4 + 0.12, 0.7)
  B.dz('wysun', wci + 0.2, 0.4)
  B.dz('wysun', obu + 0.12, 0.4)
  B.dz('wtyczka', KL1, 1)
  B.dz('klik', KL1 + 0.02, 0.8)
  B.dz('szum', lerp(KL1, KL2, 0.5), 0.5)
  B.dz('wtyczka', KL2, 1)
  B.dz('klik', KL2 + 0.02, 0.8)
  B.dz('wysun', spr + 0.06, 0.7)
  B.dz('wtyczka', inK, 1)
  B.dz('klik', inK + 0.02, 0.7)

  // ═════ 5. NETWORK na czerwono: droga jest, adres rusza z routera i cofa się ═════
  const ZAL = T(5, 'świeci') - 0.04
  const kbl = T(5, 'kabel')
  const sie = T(5, 'sieć')
  const s6 = S(6)
  const k5: Kl[] = [
    { t: s5 - 0.1, az: 18, el: 3, d: 36, cel: naPanelu(-6, 28.6, EKR_Z), fov: 27 },
    { t: ZAL + 0.12, az: 6, el: 3, d: 23, cel: naPanelu(-4.8, 30.4, EKR_Z), fov: 27 },
    { t: T(5, 'czerwono') + 0.34, az: 0, el: 3, d: 24, cel: naPanelu(-4.8, 30.4, EKR_Z), fov: 27 },
    { t: kbl + 0.16, az: -94, el: 10, d: 112, cel: [-18, 19, -18], fov: 28 },
    { t: sie - 0.1, az: -146, el: 12, d: 106 * F, cel: [-25 + P, 17, -28], fov: 28 },
    { t: s6 + 0.3, az: -158, el: 12, d: 94 * F, cel: [-27 + P, 15.6, -30], fov: 28 },
  ]
  const PR5 = [sie - 0.04, T(5, 'nie') + 0.02, T(5, 'działa') + 0.1]
  const p5 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k5)
    panel(d, siecD(t > ZAL ? 'r' : null))
    d.pokaz(ZERA)
    tyl(d, 0.25)
    kabel(d, SZARY_K, 0, 0)
    flaga(d, c, 13 + PR5.reduce((s, a) => s + 9 * impuls(t, a, 0.36), 0), { pochyl: PR5.reduce((q, a) => q + 0.1 * drga(t, a + 0.3, 4, 7), 0) })
    return c
  }
  B.ujecie({ od: s5 - 0.02, krag: { p: PORT, dl: 0.36 }, poza: (d, t) => { const c = p5(d, t); return { kadr: c, ust: jasno({ ...swiatlo(c), tlo: SZARE }) } } })
  B.ujecie({ od: ZAL, krag: { p: NET, dl: 0.4 }, poza: (d, t) => { const c = p5(d, t); return { kadr: c, ust: czerwono(swiatlo(c)) } } })
  ramkaD(ZAL + 0.2, T(5, 'czerwono') + 0.38, CZERW)
  B.podpis('NETWORK', PODP, ZAL + 0.24, T(5, 'czerwono') + 0.28, 400, 150)
  B.napis('kabel jest', kbl - 0.02, T(5, 'ale') + 0.02)
  B.napis('sieć nie działa', sie - 0.02, s6 - 0.06)
  B.dz('szum', s5, 0.4)
  B.dz('lampka', ZAL, 1)
  B.dz('uderzenie', ZAL + 0.24, 0.9)
  B.dz('szum', kbl - 0.3, 0.5)
  for (const a of PR5) {
    B.dz('wysun', a + 0.08, 0.35)
    B.dz('klik', a + 0.36, 0.6)
  }

  // ═════ 6. Dwie bramki: Connection › Wired › Wired IP Protocol, potem DHCP; każde dotknięcie przepuszcza adres dalej ═════
  const con = T(6, 'połączenie')
  const WIR = T(6, 'sieć') + 0.1
  const pro = T(6, 'protokół')
  const PRO = pro + 0.12
  const zwy = T(6, 'zwykle')
  const DHCP = T(6, 'de') + 0.04
  const s6b = T(6, 'pe') + 0.02
  const kP = (K: [number, number, number?][]): Kl[] => K.map(([t, nr, az = 0], i) => ({ t, az, el: 1, d: i % 2 ? 54 : 55.5, cel: [nr * KROK, YP, 0], fov: 28, dy: 0.045 }))
  const k6 = kP([[s6 - 0.1, -0.16, -8], [s6 + 0.8, -0.05, -3], [PRO + 0.06, 0, 4], [PRO + 0.66, 0.97, 5], [DHCP, 1, -2], [s6b + 0.24, 1.4, -6]])
  const DOJ = s6 + 0.78 // adres dojeżdża do pierwszej bramki
  const DOJ2 = PRO + 0.72
  const PR6 = [WIR - 0.24, T(6, 'sprawdź') + 0.02]
  const PR6b = [zwy + 0.1, T(6, 'być') + 0.02]
  const x6 = (t: number) => {
    if (t < DOJ) return lerp(-46, STOP_B(0), k(t, s6 - 0.1, DOJ, (x) => 0.55 * x + 0.45 * x * x))
    const odb = (a: number) => -1.6 * Math.abs(drga(t, a, 2.6, 5))
    const pr = (A: number[]) => A.reduce((s, a) => s - 2.2 * impuls(t, a, 0.24), 0)
    if (t < PRO + 0.08) return STOP_B(0) + odb(DOJ) + pr(PR6)
    if (t < DOJ2) return lerp(STOP_B(0), STOP_B(1), k(t, PRO + 0.08, DOJ2, IOQ))
    if (t < DHCP + 0.08) return STOP_B(1) + odb(DOJ2) + pr(PR6b)
    return lerp(STOP_B(1), KROK + 25, k(t, DHCP + 0.08, s6b + 0.3, IO))
  }
  const v6 = (t: number) => (x6(t) - x6(t - 0.06)) / 0.06
  const P6: Bramka[] = [
    { nr: 0, e: (t) => (t < WIR + 0.24 ? { e: 'lista', karta: 1, nag: 'Connection', poz: LISTA_0, traf: tr(t, WIR, 1) ? 1 : undefined } : { e: 'lista', karta: 1, nag: 'Connection', poz: LISTA_W('Permanent'), traf: t > PRO ? 2 : undefined }) },
    { nr: 1, e: (t) => ({ e: 'wybor', karta: 1, nag: 'Connection', nazwa: 'Wired IP Protocol', op: OP, wyb: t < DHCP + 0.06 ? I_PERM : I_DHCP, traf: tr(t, DHCP, 0.3) ? I_DHCP : undefined }) },
  ]
  B.ujecie({
    od: s6 - 0.02,
    krag: { p: PORT, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6, { dryf: 0.4 })
      bramki(d, t, c, P6)
      naTorze(d, x6(t), -0.0009 * v6(t) + 0.05 * drga(t, DOJ, 4, 6) + 0.05 * drga(t, DOJ2, 4, 6))
      return { kadr: c, ust: jasno(pustka(c)) }
    },
  })
  const dotyk = (a: number, p: V3, kol?: string) => {
    B.N.push({ od: a, doo: a + 0.45, el: (t, kadr) => <Dotyk kadr={kadr} p={p} x={(t - a) / 0.45} kol={kol} /> })
    B.dz('dotyk', a, 0.9)
  }
  const wL = (nr: number, i: number, u = 300): V3 => naBramce(nr, u, 158 + i * 78 + 38)
  const wO = (nr: number, i: number, u = 330): V3 => naBramce(nr, u, 232 + i * 78 + 38)
  B.sciezka([['Connection', con - 0.02], ['Wired', WIR - 0.06], ['Wired IP Protocol', pro - 0.02], ['DHCP', DHCP]], s6b - 0.02)
  dotyk(WIR, wL(0, 1))
  dotyk(PRO, wL(0, 2, 330))
  dotyk(DHCP, wO(1, I_DHCP))
  B.dz('szum', s6, 0.4)
  B.dz('uderzenie', DOJ, 0.5)
  B.dz('klik', DOJ, 0.5)
  B.dz('wysun', WIR + 0.28, 0.4)
  B.dz('szum', PRO + 0.3, 0.5)
  B.dz('uderzenie', DOJ2, 0.5)
  for (const a of [...PR6, ...PR6b]) B.dz('klik', a + 0.22, 0.5)
  B.dz('szum', DHCP + 0.3, 0.6)

  // ═════ 7a. Droga jest cała: adres wjeżdża do drukarki, NETWORK na zielono, w miejscu zer stoi adres ═════
  const WJAZD = S(7) - 0.02
  const ZIEL_T = WJAZD + 0.12
  const usw = T(7, 'ustaw')
  const s7b = usw - 0.16
  const k7a: Kl[] = [
    { t: s6b - 0.05, az: -112, el: 11, d: 78, cel: [-21, 18, -24], fov: 28 },
    { t: WJAZD - 0.1, az: -104, el: 9, d: 74, cel: [-10, 24, -16], fov: 28 },
    SZER(ZIEL_T + 0.42, -9, 120),
    SZER(s7b + 0.35, -2, 116),
  ]
  const OK_T = ZIEL_T + 0.46
  const slAdres = haslo({ tx: ADRES, ref: lot(s7b - 0.4, k7a, { dryf: 0 }), szer: 0.84 })
  const p7a = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k7a)
    const jest = t > WJAZD
    panel(d, siecD(jest ? 'g' : null))
    d.pokaz(jest ? JEST : ZERA)
    d.etykiety({ wystaje: 0.6, druk: 'druk', ugiecie: 0.8 })
    tyl(d, 1)
    kabel(d, SZARY_K, 0, 0)
    const x = clamp01((t - (s6b - 0.3)) / (WJAZD - s6b + 0.3))
    flaga(d, c, lerp(22, L_CALA + 4, x), { sk: 1 - k(x, 0.86, 1, IN), pochyl: 0.1 })
    slAdres(d, c, oknoSlowa(t, OK_T, s7b - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, OK_T, OK_T + 0.24, OUT)) })
    return c
  }
  B.ujecie({ od: s6b, krag: { p: [KROK * 1.4, Y_TOR, 0], dl: 0.3 }, poza: (d, t) => { const c = p7a(d, t); return { kadr: c, ust: jasno(swiatlo(c)) } } })
  B.ujecie({ od: ZIEL_T, krag: { p: LAN, dl: 0.4 }, poza: (d, t) => { const c = p7a(d, t); return { kadr: c, ust: zalane(ZIEL, swiatlo(c)) } } })
  B.dz('wtyczka', WJAZD, 0.8)
  B.dz('lampka', ZIEL_T, 0.9)
  B.dz('uderzenie', OK_T, 1)

  // ═════ 7b. Stały adres: Permanent, klawiatura; wpisany adres schodzi z pola na kabel, a Reset Network go przepuszcza ═════
  const PERM = T(7, 'stały') + 0.08
  const wpi = T(7, 'wpisz')
  const P0 = wpi + 0.08
  const OKEJ = T(7, 'koniec') + 0.22
  const KR = (OKEJ - 0.12 - P0) / ADRES.length
  const res = T(7, 'reset')
  const RESET = T(7, 'sieci') + 0.12
  const s8 = S(8)
  const nic = T(8, 'nic')
  const PR8 = [T(8, 'możesz') - 0.04, nic - 0.02, T(8, 'zmienić') + 0.12]
  const kup = T(8, 'drukarki')
  const k7: Kl[] = kP([[s7b - 0.1, 1.88, -7], [PERM, 1.99, -1], [PERM + 0.06, 2.01, 0], [wpi + 0.1, 2.98, 5], [OKEJ + 0.02, 3.01, 0], [res + 0.02, 3.95, -5], [RESET + 0.06, 3.99, 0], [s8 + 0.3, 4.3, 5]])
  const P7: Bramka[] = [
    { nr: 2, e: (t) => ({ e: 'wybor', karta: 1, nag: 'Connection', nazwa: 'Wired IP Protocol', op: OP, wyb: t < PERM + 0.06 ? I_DHCP : I_PERM, traf: tr(t, PERM, 0.3) ? I_PERM : undefined }) },
    {
      nr: 3,
      e: (t) => {
        const n = t < P0 ? 0 : Math.min(ADRES.length, Math.floor((t - P0) / KR) + 1)
        return { e: 'adres', nazwa: 'Wired IP Address', v: n ? ADRES.slice(0, n) : '0.0.0.0', traf: t >= OKEJ && t < OKEJ + 0.3 ? '✓' : n && t < OKEJ - 0.1 ? ADRES[n - 1] : undefined }
      },
    },
    { nr: 4, e: (t) => ({ e: 'reset', traf: t >= RESET ? 1 : undefined }) },
  ]
  const POLE = naBramce(3, 240, 210) // pole z adresem na klawiaturze
  const ZEJ = OKEJ + 0.08
  const NA_K = OKEJ + 0.62
  B.ujecie({
    od: s7b,
    krag: { p: H.EKR, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7, { dryf: 0.4 })
      bramki(d, t, c, P7)
      if (t > ZEJ) {
        // biała tabliczka odrywa się od pola na ekranie i schodzi na kabel przed następną bramką
        const x = k(t, ZEJ + 0.06, NA_K, IO)
        const jedz = k(t, RESET + 0.1, s8 + 0.3, IO)
        const X = lerp(lerp(POLE[0], STOP_B(4), x), 4 * KROK + 25, jedz)
        const Z = x < 0.62 ? lerp(-0.6, 5, k(x, 0, 0.3, OUT)) : lerp(5, Z_TOR, k(x, 0.62, 1, IO))
        naTorze(d, X, 0.1 * Math.sin(Math.PI * x) * -1 + 0.06 * drga(t, NA_K, 4, 6), lerp(POLE[1], Y_TOR, k(x, 0.1, 1, IO)) - 0.5 * Math.abs(drga(t, NA_K, 3, 7)), Z, lerp(0.9, 1, k(t, ZEJ, ZEJ + 0.14, OUT)))
      }
      return { kadr: c, ust: jasno(pustka(c)) }
    },
  })
  B.sciezka([['Permanent', PERM], ['Wired IP Address', wpi]], res - 0.12)
  B.sciezka([['Connection', res - 0.04], ['Networks', res - 0.03], ['Reset Network', res - 0.02]], s8 - 0.06)
  dotyk(PERM, wO(2, I_PERM))
  B.dz('dotyk', OKEJ, 0.9)
  dotyk(RESET, naBramce(4, 348, 496), ZIEL)
  B.dz('szum', s7b + 0.05, 0.4)
  B.dz('szum', wpi - 0.2, 0.4)
  for (let i = 0; i < ADRES.length; i++) B.dz('klik', P0 + i * KR, 0.28)
  B.dz('oderwij', ZEJ + 0.1, 0.5)
  B.dz('klik', NA_K, 0.7)
  B.dz('szum', RESET + 0.3, 0.6)

  // ═════ 8a. Prawdziwy ekran: trzy dotknięcia DHCP, ustawienie stoi ═════
  const k8a: Kl[] = [
    { t: s8 - 0.1, az: -20, el: 6, d: 50, cel: EK(1.2, 0.4), fov: 27 },
    { t: PR8[0], az: -8, el: 4, d: 29, cel: EK(2.6, -0.2), fov: 27 },
    { t: kup - 0.1, az: 5, el: 3, d: 25, cel: EK(2.8, -0.3), fov: 27 },
  ]
  B.ujecie({
    od: s8 - 0.04,
    krag: { p: naBramce(4, 348, 496), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k8a)
      panel(d, siecD('r'))
      d.pokaz({ e: 'wybor', karta: 1, nag: 'Connection', nazwa: 'Wired IP Protocol', op: OP, wyb: I_PERM, traf: PR8.some((a) => tr(t, a, 0.16)) ? I_DHCP : undefined })
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  for (const a of PR8) {
    B.N.push({ od: a, doo: a + 0.42, el: (t, kadr) => <Dotyk kadr={kadr} p={naEkranie(330, 232 + I_DHCP * 78 + 38)} x={(t - a) / 0.42} kol={CZERW} /> })
    B.dz('dotyk', a, 0.8)
    B.dz('prasa', a + 0.06, 0.4)
  }
  B.napis('zmiany zablokowane', nic - 0.02, kup - 0.14, { x: 1400, y: 130, rozm: 58 })
  B.dz('szum', s8, 0.4)

  // ═════ 8. Tryb chroniony: drukarki kupione od sierpnia 2025, kłódka i hasło ═════
  const sie8 = T(8, 'sierpnia')
  const try8 = T(8, 'tryb')
  const pot = T(8, 'potrzebne')
  const has = T(8, 'hasło')
  const s9 = S(9)
  const ZOL = try8 - 0.1
  const k8: Kl[] = [
    { t: kup - 0.1, az: 22, el: 9, d: 98 * F, cel: [P, 23.5, 0], fov: 28 },
    SZER(sie8 - 0.06, 8, 119),
    SZER(ZOL + 0.02, 3.5, 116),
    { t: ZOL + 0.55, az: -12, el: 7, d: 108 * F, cel: [18 + 1.4 * P, 21.5, 0], fov: 28 },
    { t: s9 + 0.4, az: -19, el: 7, d: 102 * F, cel: [18 + 1.4 * P, 21.5, 0], fov: 28 },
  ]
  const slRok = haslo({ tx: 'OD SIERPNIA 2025', ref: lot(lerp(sie8, ZOL, 0.5), k8, { dryf: 0 }), szer: 0.84 })
  const p8 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k8)
    panel(d, siecD('r'))
    d.pokaz(ZERA)
    d.etykiety({ wystaje: 0.6, druk: 'druk', ugiecie: 0.8 })
    slRok(d, c, oknoSlowa(t, sie8 + 0.02, ZOL - 0.02), TUSZ, { dy: -0.9 * (1 - k(t, sie8 + 0.02, sie8 + 0.26, OUT)) })
    return c
  }
  B.ujecie({ od: kup - 0.12, krag: { p: H.EKR, dl: 0.36 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: ZOL, krag: { p: H.EKR, dl: 0.4 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZOLTE, cien(c)) } } })
  const KLO = { od: try8 + 0.12, ha: pot + 0.05, otw: has + 0.16, doo: s9 + 0.05, x: 1340, y: 610, szarpane: [T(8, 'chroniony') + 0.3] }
  B.N.push({ od: KLO.od, doo: KLO.doo, el: (t) => <Klodka t={t} {...KLO} /> })
  B.napis('tryb chroniony', try8 + 0.06, pot - 0.04, { x: 1340, y: 150 })
  B.napis('potrzebne hasło', pot - 0.02, s9 - 0.08, { x: 1340, y: 150 })
  B.dz('szum', kup, 0.4)
  B.dz('uderzenie', sie8 + 0.04, 0.8)
  B.dz('uderzenie', KLO.od + 0.1, 0.9)
  B.dz('klik', KLO.szarpane[0], 0.6)
  for (let i = 0; i < 5; i++) B.dz('dotyk', lerp(KLO.ha, KLO.otw - 0.16, i / 4), 0.7)
  B.dz('kaseta', KLO.otw, 0.9)

  // ═════ 9. Znowu zera, NETWORK na czerwono; zgłoszenie do serwisu ═════
  const zgl = T(9, 'zgłoś')
  const k9: Kl[] = [
    { t: s9 - 0.1, az: 13, el: 5, d: 44, cel: EK(0.8, 0.6), fov: 27 },
    { t: s9 + 0.55, az: 5, el: 4, d: 30, cel: EK(0.6, 1.4), fov: 27 },
    { t: zgl + 0.2, az: -3, el: 4, d: 25, cel: EK(0.5, 1.6), fov: 27 },
  ]
  B.ujecie({
    od: s9 - 0.02,
    krag: { p: H.EKR, dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k9)
      panel(d, siecD('r'))
      d.pokaz(ZERA)
      return { kadr: c, ust: czerwono({ ...cien(c), kluczSila: 1.9, niebo: 1.5, otoczenie: 0.5 }) }
    },
  })
  B.N.push({ od: T(9, 'nie') - 0.02, doo: zgl - 0.06, el: (t, kadr) => { const a = T(9, 'nie'); return <Ramka kadr={kadr} a={wA[0]} b={wA[1]} kol={CZERW} zap={5} moc={k(t, a - 0.02, a + 0.1) * (1 - k(t, zgl - 0.18, zgl - 0.06))} sk={lerp(1.25, 1, k(t, a, a + 0.18, OUT))} /> } })
  B.dz('lampka', s9, 0.9)
  B.dz('uderzenie', s9 + 0.2, 0.9)
  B.dz('klik', T(9, 'nie'), 0.5)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: H.EKR, diody: siecD('g'), ekran: JEST })
  return q
}

export const Zt610BrakSieci = utworzFilm('ZT610', siec)
export const Zt620BrakSieci = utworzFilm('ZT620', siec)
