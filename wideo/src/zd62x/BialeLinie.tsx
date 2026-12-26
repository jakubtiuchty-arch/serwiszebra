import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import type { Kadr, V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, bieg, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import type { Wstega } from '../zt610/model'
import { LIN_T, ROLKA_R } from './etykiety'
import { SKOK, SZER, type DrukarkaFilm } from './film'
import { RW, WN } from '../zd220/wnetrze'
import { ZIEL, czyscGlowice, czyscWalek, haslo, kl, nazwaNaStart, oknoSlowa, otworzKlape, scenaKoncowa, stan, swiatlo, trzymaj, utworzFilm, zalane, zamknijKlape, type Budowa, type Koniec } from './Zestaw'
import { liniaGrzejna, zarGlowicy } from './zarGlowicy'

// Białe pionowe linie na etykietach (ZD620d, ZD620t, ZD621d, ZD621t): punkt głowicy, który nie grzeje.
// Motyw: rząd punktów grzejnych i biała linia, którą zostawia jeden z nich. Punkt i linia stoją zawsze w tej samej osi XL, a kamera patrzy
// wprost, więc w kadrze jest to ciągle ta sama kolumna. Sceny z głowicą rozsuwają się z rzędu (góra i dół), sceny z wydrukiem z linii (na boki).

/** miejsce martwego punktu (cm od osi drukarki) i linii (cm od brzegu taśmy) */
const XL = 1.3
const LS = XL + SZER / 2
/** odstęp punktów na schemacie (cm; w głowicy są dużo gęściej) i pół szerokości linii */
const KROK = 0.1
const POL = 0.05
const N0 = -65
const N1 = 41
const xP = (i: number) => XL + (N0 + i) * KROK

// ───────────────────────── własne dodatki do modelu ─────────────────────────

/** etykieta z czarnym pasem, kodem i belką: biała linia jest na niej widoczna od razu */
const rysujEtykiete = () => {
  const SK = 170
  const [W, HH] = [SZER * SK, SKOK * SK]
  const kn = plotno(Math.round(W), Math.round(HH))
  const c = kn.getContext('2d')!
  c.fillStyle = '#E7D9B4'
  c.fillRect(0, 0, W, HH)
  const m = 0.2 * SK
  c.save()
  c.shadowColor = 'rgba(70,50,10,.45)'
  c.shadowBlur = 5
  c.fillStyle = '#FBFBF8'
  c.beginPath()
  c.roundRect(m, 0.15 * SK, W - 2 * m, HH - 0.3 * SK, 0.16 * SK)
  c.fill()
  c.restore()
  const L = m + 0.35 * SK
  const R = W - L
  c.fillStyle = '#15171A'
  c.fillRect(L, 0.45 * SK, R - L, 1.5 * SK)
  c.fillStyle = '#FBFBF8'
  c.font = `800 ${0.8 * SK}px InterHC, Inter, Arial, sans-serif`
  c.fillText('REGAŁ 12', L + 0.3 * SK, 1.49 * SK)
  c.textAlign = 'right'
  c.fillText('B07', R - 0.3 * SK, 1.49 * SK)
  c.fillStyle = '#15171A'
  const KR: number[] = []
  let x = 11
  for (let i = 0; i < 81; i++) KR.push(1 + ((x = (x * 31 + 17) % 101) % 4))
  const j = (R - L) / KR.reduce((a, b) => a + b, 0)
  let u = L
  KR.forEach((g, i) => {
    if (i % 2 === 0) c.fillRect(u, 2.25 * SK, g * j, 1.8 * SK)
    u += g * j
  })
  c.fillRect(L, 4.35 * SK, R - L, 0.5 * SK)
  return tekstura(kn, true)
}
/** własny nadruk na wstędze (Wstega.ustaw przywraca swój przy następnej klatce) */
const nadruk = (t: Wstega, tx: THREE.Texture) => {
  ;(t as unknown as { matG: THREE.MeshStandardMaterial }).matG.map = tx
}

type Dodane = { et: THREE.Texture; na: (x: number, u: number, n: number) => V3; rzad: THREE.InstancedMesh; pas: THREE.Mesh; brud: THREE.Mesh; alk: THREE.InstancedMesh; rolki: THREE.Object3D[] }
const DODANE = new WeakMap<DrukarkaFilm, Dodane>()
const ZAR = new THREE.Color('#FFC83C')
const ZIMNY = new THREE.Color('#2B1A10')
const MARTWY = new THREE.Color('#040404')
const dodane = (d: DrukarkaFilm): Dodane => {
  const j = DODANE.get(d)
  if (j) return j
  const t = d.typ === 't'
  const Z = d.b.Z
  // rodzic i miejsce rzędu: klapa („d”) albo wózek („t”); n = kierunek od głowicy do etykiet w układzie rodzica
  const rodzic: THREE.Object3D = t ? d.w.wozek!.children[0] : d.klapaW
  const na = (x: number, u: number, n: number): V3 => (t ? [x, LIN_T[1] / 10 - 0.025 - u, Z(LIN_T[0]) + 0.012 + n] : [x, (WN.d.wal[1] + RW + 0.35) / 10 - 0.012 - n, Z(WN.d.wal[0]) - u])
  const ile = N1 - N0 + 1
  const rzad = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }), ile)
  rzad.frustumCulled = false
  for (let i = 0; i < ile; i++) rzad.setColorAt(i, ZIMNY)
  // podkład rzędu: bez niego świecące punkty giną na jasnej płytce i miedzianych ścieżkach
  const pas = new THREE.Mesh(new THREE.BoxGeometry((ile + 1) * KROK, t ? 0.22 : 0.012, t ? 0.012 : 0.22), new THREE.MeshStandardMaterial({ color: '#6B452F', roughness: 0.7 }))
  pas.position.set(...na((xP(0) + xP(ile - 1)) / 2, 0, -0.004))
  const brud = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16), new THREE.MeshStandardMaterial({ color: '#0B0A09', roughness: 0.95 }))
  brud.scale.set(0.105, t ? 0.16 : 0.03, t ? 0.03 : 0.16)
  brud.position.set(...na(XL + 0.01, 0.02, 0.01))
  // cienka warstwa alkoholu: krople wzdłuż rzędu, schną od środka
  const alk = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 14), new THREE.MeshPhysicalMaterial({ color: '#6E9DB8', roughness: 0.04, transparent: true, opacity: 0.32, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false }), 24)
  alk.frustumCulled = false
  rodzic.add(rzad, pas, brud, alk)
  // pięć zużytych rolek: kopie rolki z modelu, ustawione bokiem do widza (gilza w środku), czyli też rząd punktów
  // ustawienie etykiet z bieżącej sceny wraca po skopiowaniu rolki (inaczej pierwsza próbka obrazu ma je w położeniu początkowym)
  const bylo = d.etO ?? (d.tasma.g.visible ? {} : null)
  d.etykiety({})
  const rolki = Array.from({ length: 5 }, () => {
    const g = new THREE.Group()
    const r = d.rolka.clone(true)
    r.visible = true
    r.position.set(0, 0, 0)
    r.rotation.set(0, 0, 0)
    g.add(r)
    g.rotation.y = -Math.PI / 2
    d.g.add(g)
    return g
  })
  d.etykiety(bylo)
  const n: Dodane = { et: rysujEtykiete(), na, rzad, pas, brud, alk, rolki }
  const zeruj = () => {
    rzad.visible = pas.visible = brud.visible = alk.visible = false
    for (const r of rolki) r.visible = false
  }
  zeruj()
  d.poZeruj.push(zeruj)
  DODANE.set(d, n)
  return n
}
/** rząd punktów: moc(x) = jak mocno grzeje punkt w miejscu x; martwy = jak bardzo ten z linii nie działa (1 = czarny) */
const punkty = (d: DrukarkaFilm, moc: (x: number) => number, martwy = 1) => {
  const { rzad, pas, na } = dodane(d)
  rzad.visible = pas.visible = true
  const c = new THREE.Color()
  const m4 = new THREE.Matrix4()
  for (let i = 0; i < rzad.count; i++) {
    const zly = i === -N0 ? martwy : 0
    const m = clamp01(moc(xP(i))) * (1 - zly)
    rzad.setColorAt(i, c.copy(ZIMNY).lerp(ZAR, m).lerp(MARTWY, zly))
    // punkt, który grzeje, robi się wyraźnie większy
    const [a, b] = [lerp(lerp(0.033, 0.047, m), 0.046, zly), lerp(lerp(0.045, 0.092, m), 0.088, zly)]
    rzad.setMatrixAt(i, m4.makeScale(a, d.typ === 't' ? b : 0.016, d.typ === 't' ? 0.016 : b).setPosition(...na(xP(i), 0, 0)))
  }
  rzad.instanceColor!.needsUpdate = true
  rzad.instanceMatrix.needsUpdate = true
}
/** alkohol na głowicy: ile (0..1) zostało, schnie od środka na zewnątrz */
const alkohol = (d: DrukarkaFilm, ile: number) => {
  const { alk } = dodane(d)
  alk.visible = ile > 0.01
  const t = d.typ === 't'
  const m4 = new THREE.Matrix4()
  for (let i = 0; i < alk.count; i++) {
    const x = lerp(-5.1, 5.1, (i + 0.5) / alk.count) + 0.12 * Math.sin(i * 5.3)
    const s = clamp01(ile * 1.9 - 0.9 * (1 - Math.abs(x) / 5.1) + 0.12 * Math.sin(i * 2.7)) ** 0.6
    const [a, b] = [(0.27 + 0.07 * Math.sin(i * 3.1)) * s, (0.115 + 0.025 * Math.sin(i * 7.7)) * s]
    const u = 0.1 + 0.08 * Math.sin(i * 4.1)
    const Z = d.b.Z
    m4.makeScale(a + 1e-4, (t ? b : 0.018 * s) + 1e-4, (t ? 0.018 * s : b) + 1e-4)
    if (t) m4.setPosition(x, LIN_T[1] / 10 - 0.03 - u, Z(LIN_T[0]) + 0.015)
    else m4.setPosition(x, (WN.d.wal[1] + RW + 0.35) / 10 - 0.012, Z(WN.d.wal[0]) - u)
    alk.setMatrixAt(i, m4)
  }
  alk.instanceMatrix.needsUpdate = true
}
/** rytm grzania podczas druku */
const druk = (t: number, x: number) => 0.88 + 0.12 * Math.sin(t * 40 + x * 9)
/** etykiety z własnym nadrukiem; linia = z białą linią */
const etykiety = (d: DrukarkaFilm, p: number, wystaje: number, linia = true, pol = POL) => {
  d.etykiety({ posuw: p, wystaje, druk: 'druk' })
  nadruk(d.wydruk, dodane(d).et)
  d.wydruk.martwe(linia ? [LS] : [], pol)
}

// ───────────────────────── przejścia z motywu ─────────────────────────

/** scena rozsuwa się na boki z pionowej linii w kolumnie x */
const zLinii = (t0: number, x = 960, dl = 0.36) => (t: number) => {
  const u = k(t, t0, t0 + dl, IOQ)
  if (u >= 1) return null
  const w = u * Math.max(x, 1920 - x)
  return w < 1 ? 'M0 0Z' : `M${(x - w).toFixed(1)} 0H${(x + w).toFixed(1)}V1080H${(x - w).toFixed(1)}Z`
}
/** scena rozsuwa się w górę i w dół z poziomego rzędu na wysokości y */
const zRzedu = (t0: number, y = 540, dl = 0.36) => (t: number) => {
  const u = k(t, t0, t0 + dl, IOQ)
  if (u >= 1) return null
  const h = u * Math.max(y, 1080 - y)
  return h < 1 ? 'M0 0Z' : `M0 ${(y - h).toFixed(1)}H1920V${(y + h).toFixed(1)}H0Z`
}
/** minuta: 60 punktów w okręgu zapala się po kolei */
const Minuta: React.FC<{ t: number; od: number; a: number; b: number; doo: number; x: number; y: number }> = ({ t, od, a, b, doo, x, y }) => {
  const u = 60 * clamp01((t - a) / (b - a))
  const we = k(t, od, od + 0.26, SPR)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, od, od + 0.12) * (1 - k(t, doo - 0.14, doo)) }}>
      <g transform={`translate(${x} ${y}) scale(${lerp(0.82, 1, we) * (1 + 0.05 * Math.abs(drga(t, b, 5, 7)))})`}>
        <circle r={186} fill="#FFFFFF" />
        {Array.from({ length: 60 }, (_, i) => {
          const f = (i / 60) * 2 * Math.PI
          const m = k(u, i, i + 1, (v) => v)
          return <circle key={i} cx={150 * Math.sin(f)} cy={-150 * Math.cos(f)} r={lerp(4.6, 6.6, m)} fill={m > 0 ? `rgb(${lerp(200, 240, m)},${lerp(208, 122, m)},${lerp(214, 20, m)})` : '#C8D0D6'} />
        })}
        <text y={34} textAnchor="middle" fontSize={92} fontWeight={750} letterSpacing="-0.03em" fill={TUSZ}>
          1 min
        </text>
      </g>
    </svg>
  )
}

const linie = (B: Budowa): Koniec => {
  const { T, H } = B
  const { K, F } = H
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => B.S(n))
  const PUNKT = liniaGrzejna(H, XL)
  const [, GY, GZ] = PUNKT
  const [, WY, WZ] = H.WYL
  /** kamera na linii: w kadrze stoi ona zawsze w środkowej kolumnie */
  const jazda = (t: number, q: Kl[]) => lot(t, q, { dryf: 0 })
  /** przód otwartej głowicy, kamera na osi linii */
  const g = (t: number, d: number, o: { x?: number; dy?: number; el?: number; az?: number } = {}): Kl => ({ t, az: o.az ?? 0, el: o.el ?? (H.t ? 4 : 8), d, cel: [o.x ?? XL, GY + (o.dy ?? 0), GZ], fov: 28 })

  // ═════ 1. Jazda wzdłuż linii po etykietach aż do wylotu; czerwone zalanie z miejsca, w którym powstaje linia ═════
  const bia1 = T(1, 'białe')
  const ZAL = bia1 - 0.36
  const W1 = ZAL + 0.24
  const DLG = 38
  const nz = nazwaNaStart(B, null)
  // podpis dopiero na ciemnym przodzie drukarki, żeby nie zasłaniał druku na etykietach
  B.napis(`Zebra ${H.w}`, lerp(nz.N, ZAL, 0.62), ZAL)
  const P1 = (t: number) => 20 + 8.5 * t
  const k1: Kl[] = [
    { t: nz.N - 0.05, az: 0, el: 50, d: 15 * F, cel: [XL, 0.2, WZ + 21], fov: 32 },
    { t: lerp(nz.N, ZAL, 0.33), az: 0, el: 42, d: 17 * F, cel: [XL, 0.8, WZ + 14], fov: 32 },
    { t: lerp(nz.N, ZAL, 0.6), az: 0, el: 27, d: 22 * F, cel: [XL, WY - 1.4, WZ + 4], fov: 32 },
    { t: ZAL - 0.1, az: 0, el: 20, d: 17 * F, cel: [XL, WY - 0.2, WZ + 1.2], fov: 32 },
    { t: ZAL + 0.4, az: 0, el: 18, d: 15 * F, cel: [XL, WY, WZ + 0.6], fov: 32 },
  ]
  const p1 = (d: DrukarkaFilm, t: number) => {
    stan(d, H, 'gotowa', t)
    d.barwiaca({ posuw: P1(t) })
    etykiety(d, P1(t), DLG, true, t < ZAL ? POL : 0.075)
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = lot(t, nz.kad); p1(d, t); nz.rys(d, c, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: nz.N, krag: { p: [XL, WY - 2, WZ + 3], dl: 0.4 }, poza: (d, t) => { const c = jazda(t, k1); p1(d, t); return { kadr: c, ust: swiatlo(c) } } })
  const k1b: Kl[] = [
    kl(ZAL, K.przod, { az: -4, el: 9, dm: 1.36, cel: [0, H.YG * 0.68, 0] }),
    kl(s2 + 0.3, K.przod, { az: 3, el: 9, dm: 1.44, cel: [0, H.YG * 0.7, 0] }),
  ]
  const s1w = haslo({ tx: 'BIAŁE LINIE', ref: lot(s2 - 0.4, k1b, { dryf: 0 }), szer: 0.74 })
  B.ujecie({
    od: ZAL,
    krag: { p: [XL, WY, WZ + 0.3], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k1b)
      p1(d, t)
      s1w(d, c, oknoSlowa(t, W1, s2 - 0.08), '#FFFFFF', { dy: -0.9 * (1 - k(t, W1, W1 + 0.26, OUT)) })
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.dz('druk', 0, 0.45, { dl: ZAL + 0.1 })
  B.dz('szum', nz.N, 0.4)
  B.dz('uderzenie', W1, 1)

  // ═════ 2–3a. Rząd punktów zapala się przed kamerą, jeden zostaje ciemny; spod niego wychodzi etykieta z linią; na punkcie leży brud ═════
  const rze = T(2, 'rzędem')
  const osm = T(2, 'setek')
  const bia = T(2, 'biała')
  const pkt = T(2, 'punkt')
  const nie = T(2, 'nie')
  const bru = T(3, 'brudny')
  const ODT = bru + 0.54
  const k2: Kl[] = [
    g(s2 - 0.1, 9, { x: -3.6 }),
    g(rze - 0.25, 6.2, { x: -3.2 }),
    g(osm + 0.2, 5.2, { x: -1.2 }),
    g(bia - 0.1, 5.2),
    g(pkt - 0.15, 25 * F, { dy: -3.6 }),
    g(pkt + 0.2, 24 * F, { dy: -3.5 }),
    g(nie + 0.35, 6.4, { dy: -0.5 }),
    g(s3 + 0.1, 5.6, { dy: -0.3 }),
    g(bru, 3.4, { dy: -0.05 }),
    g(ODT + 0.4, 3.1),
  ]
  // „d”: niżej etykieta odchodzi od klapy, żeby jej krawędź nie przebijała przez druk
  const ODS = H.t ? 0 : 1.6
  const przod = (t: number) => jazda(t, k2).cel[0] + 0.8
  const DL = (t: number) => 9.6 * k(t, bia - 0.1, nie + 0.2, IO)
  const spadl = (t: number) => 26 * k(t, s3 - 0.16, s3 + 0.3, IN)
  B.ujecie({
    od: s2 - 0.08,
    sc: zRzedu(s2 - 0.08),
    poza: (d, t) => {
      const c = jazda(t, k2)
      d.otworz(1)
      stan(d, H, 'otwarta', t)
      d.barwiaca(null)
      d.etykiety({ wystaje: -8, druk: 'puste' })
      dodane(d).brud.visible = true
      const f = t < bia ? przod(t) : 30
      const gas = 1 - 0.55 * k(t, s3 + 0.1, s3 + 0.5)
      punkty(d, (x) => gas * k(f - x, 0, 0.5, (v) => v) * druk(t, x))
      const [L, y0] = [DL(t), spadl(t)]
      if (L > 0.05 && y0 < 25) {
        d.tasmy[0].ustaw(0, L, (s) => [GZ + 0.55 + ODS * k(s, 0, 2.2, IO), GY - 0.12 - y0 - s], -SZER / 2, L + 0.15, 'druk', SZER)
        nadruk(d.tasmy[0], dodane(d).et)
        d.tasmy[0].martwe([LS], POL)
      }
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('rząd setek punktów', rze, bia - 0.1)
  B.podpis('nie grzeje', PUNKT, nie + 0.18, s3 - 0.02, -420, -170)
  B.podpis('brud', PUNKT, T(3, 'tylko') - 0.02, ODT - 0.06, -340, 230)
  B.dz('szum', s2 - 0.02, 0.45)
  B.dz('prad', rze - 0.1, 0.4)
  B.dz('druk', bia - 0.1, 0.4, { dl: nie - bia + 0.3 })
  B.dz('lampka', nie, 0.8)
  B.dz('wysun', s3 + 0.05, 0.45)
  B.dz('dotyk', bru, 0.7)

  // ═════ 3b. Klapa w górę; głowica żarzy się: może być gorąca ═════
  const otw = T(3, 'otwórz')
  const uwa = T(3, 'uważaj')
  const glo = T(3, 'głowica')
  const gor = T(3, 'gorąca')
  const ZY = H.ZATRZ(-1)[1]
  const k3: Kl[] = [
    // z boku, żeby było widać żółty zatrzask i jego ruch
    kl(ODT, K.przod, { az: -40, el: 20, dm: 0.8, cel: [-2, ZY + 0.6, 1] }),
    kl(otw + 0.1, K.przod, { az: -50, el: 16, dm: 0.74, cel: [-3, ZY, 1] }),
    kl(otw + 0.6, K.przod, { az: -49, el: 16, dm: 0.76, cel: [-3, ZY + 0.2, 1] }),
    kl(uwa + 0.25, K.otwarta, { az: -30, dm: 0.92 }),
    kl(glo + 0.3, K.glowica, { az: -14, dm: 1.12 }),
    kl(s4 + 0.1, K.glowica, { az: -6, dm: 0.94 }),
  ]
  const zdjeta = (d: DrukarkaFilm, x: number) => {
    // taśma barwiąca wychodzi z wózka do przodu i w prawo, w całości
    if (!H.t) return
    if (x >= 1) return d.barwiaca(null)
    d.barwiaca({})
    d.kalka.position.set(44 * x ** 1.6, 5 * x, 20 * Math.sin((Math.PI / 2) * Math.min(1, x * 1.6)))
  }
  B.ujecie({
    od: ODT,
    sc: zLinii(ODT),
    poza: (d, t) => {
      const c = lot(t, k3)
      stan(d, H, 'otwarta', t, { z: 'gotowa', x: k(t, otw + 0.52, otw + 0.62) })
      otworzKlape(d, t, otw + 0.58, otw + 1.22)
      d.zatrzaskPociagnij(k(t, otw + 0.2, otw + 0.46, OUT) * (1 - k(t, otw + 0.74, otw + 0.94)))
      zdjeta(d, k(t, uwa + 0.1, uwa + 0.8, Easing.bezier(0.5, 0, 0.7, 0.6)))
      etykiety(d, 5.2, lerp(3.4, -8, k(t, uwa - 0.1, glo + 0.3, IO)))
      zarGlowicy(d, k(t, glo - 0.25, gor + 0.05, IO) * (0.96 + 0.04 * Math.sin(t * 7)))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.podpis('żółty zatrzask, z obu stron', (t) => H.naKlapie(H.ZATRZ(-1), k(t, otw + 0.58, otw + 1.22, Easing.bezier(0.45, 0, 0.25, 1))), ODT + 0.16, otw + 0.62, -330, 210)
  B.napis('otwórz pokrywę', otw + 0.6, glo - 0.12)
  B.napis('głowica może być gorąca', glo - 0.05, s4 - 0.06)
  B.dz('klik', otw + 0.3, 0.8)
  B.dz('pokrywa', otw + 0.7, 0.8)
  if (H.t) B.dz('wysun', uwa + 0.2, 0.5)
  B.dz('prad', glo - 0.1, 0.5)

  // ═════ 4. Patyczek z alkoholem od środka na zewnątrz: za nim punkty świecą, także ten martwy ═════
  const prz = T(4, 'przetrzyj')
  const zew = T(4, 'zewnątrz')
  const [CA, CM, CB] = [prz - 0.05, prz + 1.0, zew + 0.75]
  const k4: Kl[] = [
    g(s4 - 0.1, 24, { x: 0.4, dy: -1 }),
    g(CA, 19, { x: 1.2, dy: -0.8 }),
    g(CM - 0.2, 15.5, { x: 2.2, dy: -0.6 }),
    g(CB - 0.3, 16, { x: -1.6, dy: -0.6 }),
    g(s5 + 0.2, 22, { x: 0, dy: -0.9 }),
  ]
  B.ujecie({
    od: s4 - 0.08,
    sc: zRzedu(s4 - 0.08),
    poza: (d, t) => {
      const c = jazda(t, k4)
      d.otworz(1)
      stan(d, H, 'otwarta', t)
      d.barwiaca(null)
      d.etykiety({ wystaje: -8, druk: 'puste' })
      const W = 6
      const E = Easing.bezier(0.45, 0.05, 0.55, 0.95)
      czyscGlowice(d, H, t, CA, CM, CB)
      const pr = W * k(t, CA, CM - 0.28, E)
      const le = -W * k(t, CM, CB, E)
      dodane(d).brud.visible = pr < XL + 0.1
      punkty(d, (x) => (x >= 0 ? k(pr - x, 0.35, 1.1) : k(x - le, 0.35, 1.1)) * druk(t, x), 1 - k(pr, XL + 0.4, XL + 1.2))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('patyczek z alkoholem', T(4, 'patyczkiem') - 0.04, prz - 0.1)
  B.napis('od środka na zewnątrz', prz - 0.02, s5 - 0.12)
  B.dz('szum', s4, 0.4)
  B.dz('nasun', CA + 0.3, 0.5)
  B.dz('lampka', CA + 0.55, 0.9)
  B.dz('nasun', CM + 0.35, 0.5)

  // ═════ 5. Wałek: obracaj i zbieraj klej ═════
  const wal = T(5, 'wałek')
  const obr = T(5, 'obracaj')
  const kle = T(5, 'klej')
  const [WA, WB] = [wal - 0.1, Math.min(kle + 0.35, s6 - 0.15)]
  const k5: Kl[] = [
    kl(s5 - 0.1, K.walek, { az: -8, dm: 1.16 }),
    kl(WA, K.walek, { az: -12, dm: 0.96, cel: [-1, H.WALEK[1], H.WALEK[2] - 0.4] }),
    kl(s6 + 0.3, K.walek, { az: -20, el: 30, dm: 0.92, cel: [1.2, H.WALEK[1], H.WALEK[2] - 0.4] }),
  ]
  B.ujecie({
    od: s5 - 0.06,
    sc: zRzedu(s5 - 0.06),
    poza: (d, t) => {
      const c = lot(t, k5)
      d.otworz(1)
      stan(d, H, 'otwarta', t)
      d.barwiaca(null)
      d.etykiety({ wystaje: -8, druk: 'puste' })
      czyscWalek(d, H, t, WA, WB)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('wyczyść wałek', T(5, 'wyczyść') - 0.04, obr - 0.12, { y: 900 })
  B.napis('obracaj i zbieraj klej', obr - 0.03, s6 - 0.12, { y: 900 })
  B.dz('szum', s5, 0.4)
  B.dz('nasun', WA + 0.3, 0.5)
  B.dz('nasun', WA + 1.3, 0.4)

  // ═════ 6. „d”: minuta na wyschnięcie; „t”: pomarszczona taśma barwiąca też zostawia białe miejsca ═════
  if (!H.t) {
    const odc = T(6, 'odczekaj')
    const k6: Kl[] = [g(s6 - 0.1, 15, { x: -0.6, dy: -0.4 }), g(s7 + 0.3, 21, { x: 1.4, dy: -1.6 })]
    B.ujecie({
      od: s6 - 0.08,
      sc: zRzedu(s6 - 0.08),
      poza: (d, t) => {
        const c = jazda(t, k6)
        d.otworz(1)
        stan(d, H, 'otwarta', t)
        d.etykiety({ wystaje: -8, druk: 'puste' })
        punkty(d, () => 0, 0)
        alkohol(d, 1 - k(t, odc + 0.1, s7 - 0.35, (v) => v))
        return { kadr: c, ust: swiatlo(c) }
      },
    })
    B.napis('odczekaj minutę', odc - 0.04, s7 - 0.1)
    B.N.push({ od: odc, doo: s7 - 0.04, el: (t) => <Minuta t={t} od={odc} a={odc + 0.15} b={s7 - 0.35} doo={s7 - 0.04} x={960} y={730} /> })
    B.dz('licznik', odc + 0.3, 0.5)
    B.dz('klik', s7 - 0.35, 0.7)
  } else {
    const pom = T(6, 'pomarszczona')
    const zos = T(6, 'zostawia')
    const DR = zos - 0.16
    const k6: Kl[] = [
      kl(s6 - 0.1, K.tasma, { az: -34, dm: 0.86 }),
      kl(pom - 0.1, K.tasma, { az: -20, dm: 0.66, cel: [0, GY + 0.8, GZ] }),
      kl(DR + 0.3, K.tasma, { az: -10, dm: 0.5, cel: [0, GY + 0.8, GZ] }),
    ]
    B.ujecie({
      od: s6 - 0.08,
      sc: zRzedu(s6 - 0.08),
      poza: (d, t) => {
        const c = lot(t, k6)
        d.otworz(1)
        stan(d, H, 'otwarta', t)
        d.etykiety({ wystaje: 0.5, druk: 'puste' })
        d.barwiaca({ zm: 0.9 * k(t, pom - 0.25, pom + 0.5, IO), posuw: 2.4 * k(t, pom - 0.3, DR + 0.2, IO) })
        return { kadr: c, ust: swiatlo(c) }
      },
    })
    const k6b: Kl[] = [
      { t: DR, az: 0, el: 38, d: 21, cel: [0, WY - 1.6, WZ + 3.4], fov: 32 },
      { t: s7 + 0.3, az: 0, el: 40, d: 19, cel: [0, WY - 2.2, WZ + 4.2], fov: 32 },
    ]
    B.ujecie({
      od: DR,
      sc: zLinii(DR),
      poza: (d, t) => {
        const c = lot(t, k6b)
        stan(d, H, 'gotowa', t)
        const p = 3 + bieg(t, DR, s7 - 0.35, 9)
        d.barwiaca({ posuw: p, zm: 0.9 })
        etykiety(d, p, 11, false)
        d.wydruk.kreski(1, 1.6)
        return { kadr: c, ust: swiatlo(c) }
      },
    })
    B.napis('obejrzyj taśmę barwiącą', T(6, 'obejrzyj') - 0.04, pom - 0.14)
    B.napis('pomarszczona taśma', pom - 0.04, DR - 0.02)
    B.napis('białe miejsca', T(6, 'białe') - 0.06, s7 - 0.1)
    B.dz('szum', s6, 0.35)
    B.dz('marszcz', pom, 0.8)
    B.dz('druk', DR, 0.4, { dl: s7 - 0.35 - DR })
  }

  // ═════ 7. Klapa w dół i test: wyłącz, przytrzymaj przycisk wysuwu i włącz ═════
  const zam = T(7, 'zamknij')
  const wyl = T(7, 'wyłącz')
  const trz = T(7, 'przytrzymaj')
  const wla = T(7, 'włącz')
  const ZAT = zam + 0.8
  const [MA, MB] = [wyl + 0.06, wyl + 0.7] // przycisk zasilania: wyłączenie
  const WL = wla + 0.02 // i włączenie
  const PUSC = WL + 0.72
  const MOC = s8 + 0.5
  const pan: V3 = [K.panel.cel[0], K.panel.cel[1] + 0.9, K.panel.cel[2]]
  const k7: Kl[] = [
    kl(s7, K.otwarta, { az: -20, dm: 1.0 }),
    kl(ZAT, K.calosc, { az: -16, dm: 1.0 }),
    kl(wyl - 0.3, K.calosc, { az: -14, el: 28, dm: 1.0, cel: [0, H.YG * 0.52, 0] }),
    kl(wyl + 0.16, K.panel, { dm: 1.06, cel: pan }),
    kl(MOC, K.panel, { az: -3, dm: 0.95, cel: pan }),
  ]
  B.ujecie({
    od: s7 - 0.06,
    krag: { p: H.t ? [0, WY, WZ + 1] : PUNKT, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7)
      if (t < zam) d.otworz(1)
      else zamknijKlape(d, t, zam, ZAT)
      if (t < wyl) stan(d, H, 'gotowa', t, { z: 'otwarta', x: k(t, ZAT, ZAT + 0.1) })
      else stan(d, H, 'gotowa', t, { moc: t < trz ? 1 - k(t, MB - 0.24, MB) : k(t, WL + 0.26, WL + 0.5) })
      d.wcisnij('moc', trzymaj(t, MA, MB) + trzymaj(t, WL, WL + 0.4))
      d.wcisnij('feed', trzymaj(t, trz, PUSC))
      d.barwiaca({})
      d.etykiety({ posuw: 0.2, wystaje: 0.4, druk: 'puste' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('zamknij pokrywę', zam - 0.03, T(7, 'zrób') - 0.08)
  B.napis('zrób test', T(7, 'zrób') - 0.02, wyl - 0.12)
  B.napis('wyłącz drukarkę', wyl - 0.04, trz - 0.1)
  B.napis('trzymaj przycisk wysuwu', trz - 0.02, wla - 0.1)
  B.napis('trzymaj i włącz drukarkę', wla - 0.02, PUSC + 0.16)
  B.R.push({ i: 'moc', od: MA, doo: MB }, { i: 'feed', od: trz, doo: PUSC }, { i: 'moc', od: WL, doo: WL + 0.4 })
  B.dz('pokrywa', zam + 0.2, 0.6)
  B.dz('uderzenie', ZAT, 0.9)
  B.dz('klik', MA, 0.8)
  B.dz('klik', trz, 0.8)
  B.dz('klik', WL, 0.8)
  B.dz('lampka', WL + 0.3, 0.8)
  B.dz('klik', PUSC, 0.5)

  // ═════ 8. Zielone zalanie z przycisku: etykieta wychodzi już bez linii, GOTOWE; potem pięć rolek w rzędzie ═════
  const czy = T(8, 'czyść')
  const SLO = T(8, 'gotowe') - 0.2
  const KON = czy + 0.1
  const R0 = ROLKA_R[H.typ]
  const XR = (i: number) => (H.t ? 21 : 19) + i * (2 * R0 + 1.1)
  const LAD = (i: number) => czy + 0.62 + i * 0.17
  const k8: Kl[] = [
    { t: MOC - 0.4, az: 0, el: 38, d: 21 * F, cel: [0, WY - 1.4, WZ + 3.4], fov: 30 },
    { t: SLO - 0.34, az: 0, el: 36, d: 19 * F, cel: [0, WY - 1.5, WZ + 3.4], fov: 30 },
    kl(SLO + 0.06, K.przod, { az: -3, el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
    kl(KON, K.przod, { az: 0, el: 8, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
    { t: czy + 0.6, az: 0, el: 9, d: 250, cel: [H.t ? 34 : 32, 10, 0], fov: 14 },
    { t: s9 + 0.3, az: 0, el: 9, d: 236, cel: [H.t ? 34 : 33, 10, 0], fov: 14 },
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lot((SLO + KON) / 2, k8, { dryf: 0 }), szer: 0.74 })
  B.ujecie({
    od: MOC - 0.36,
    krag: { p: H.GUZ.feed, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k8)
      stan(d, H, 'gotowa', t)
      const p = bieg(t, MOC - 0.36, KON + 0.1, 8.4)
      d.barwiaca({ posuw: p })
      etykiety(d, 5.6 + p, Math.min(12, 2.4 + p), false)
      s8w(d, c, oknoSlowa(t, SLO, KON), '#FFFFFF', { dy: -0.9 * (1 - k(t, SLO, SLO + 0.24, OUT)) })
      dodane(d).rolki.forEach((r, i) => {
        const a = LAD(i)
        // rolki wtaczają się po blacie z prawej i stają jedna za drugą
        const x = 95 * (1 - k(t, a - 0.72, a, (v) => 1 - (1 - v) ** 1.7)) + 0.6 * drga(t, a, 3, 6)
        r.visible = t > a - 0.72
        r.position.set(XR(i) + x, R0, 0)
        r.children[0].rotation.x = x / R0
      })
      return { kadr: c, ust: zalane(ZIEL, c, { cienR: 60, cienCel: [30, 4, 0] }) }
    },
  })
  B.napis('czyść głowicę co pięć rolek', KON + 0.08, s9 - 0.1)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', MOC - 0.2, 0.4, { dl: KON - MOC + 0.2 })
  B.dz('uderzenie', SLO + 0.04, 0.6)
  B.dz('nasun', czy + 0.2, 0.6)
  for (let i = 0; i < 5; i++) B.dz('dotyk', LAD(i), 0.4 + 0.08 * i)

  // ═════ 9. Linia wraca zawsze w tym samym miejscu: punkt spalony, głowica do wymiany ═════
  const tym = T(9, 'tym')
  const ten = T(9, 'ten')
  const spa = T(9, 'spalony')
  const wym = T(9, 'wymienić')
  const zgl = T(9, 'zgłoś')
  const HEAD = ten - 0.16
  const k9: Kl[] = [
    { t: s9 - 0.1, az: 0, el: 46, d: 20 * F, cel: [XL, 1.8, WZ + 10], fov: 32 },
    { t: tym, az: 0, el: 36, d: 24 * F, cel: [XL, WY - 0.1, WZ + 5], fov: 32 },
    { t: HEAD + 0.4, az: 0, el: 26, d: 21 * F, cel: [XL, WY + 0.3, WZ + 2.6], fov: 32 },
  ]
  B.ujecie({
    od: s9 - 0.06,
    sc: zLinii(s9 - 0.06),
    poza: (d, t) => {
      const c = jazda(t, k9)
      stan(d, H, 'gotowa', t)
      const p = 30 + bieg(t, s9 - 0.5, HEAD + 0.5, 12)
      d.barwiaca({ posuw: p })
      etykiety(d, p, DLG)
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  const k9b: Kl[] = [
    g(HEAD, 11, { dy: -0.3 }),
    g(spa, 4.2, { dy: -0.05 }),
    g(wym - 0.15, 4.0),
    g(wym + 0.5, 17.5 * F, { dy: -1.0, x: XL * 0.3 }),
    g(zgl + 0.4, 16 * F, { dy: -0.9, x: XL * 0.3 }),
  ]
  B.ujecie({
    od: HEAD,
    sc: zRzedu(HEAD),
    poza: (d, t) => {
      const c = jazda(t, k9b)
      d.otworz(1)
      stan(d, H, 'otwarta', t)
      d.barwiaca(null)
      d.etykiety({ wystaje: -8, druk: 'puste' })
      punkty(d, (x) => druk(t, x), 1)
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.napis('zawsze w tym samym miejscu', T(9, 'zawsze') - 0.04, HEAD - 0.02)
  B.podpis('punkt spalony', PUNKT, spa - 0.04, wym - 0.14, -400, -220)
  B.napis('głowica do wymiany', wym - 0.03, zgl - 0.14)
  B.dz('szum', s9, 0.45)
  B.dz('druk', s9, 0.45, { dl: HEAD - s9 })
  B.dz('uderzenie', spa, 0.8)
  B.dz('szum', wym, 0.4)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: PUNKT })
  return q
}

export const Zd620dBialeLinie = utworzFilm('ZD620d', linie)
export const Zd620tBialeLinie = utworzFilm('ZD620t', linie)
export const Zd621dBialeLinie = utworzFilm('ZD621d', linie)
export const Zd621tBialeLinie = utworzFilm('ZD621t', linie)
