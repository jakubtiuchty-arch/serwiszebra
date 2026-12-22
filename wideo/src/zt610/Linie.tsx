import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type Ustawienia, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { wysun } from '../zt231/Docisk'
import { CZERW, IOQ, czerwono, jasno, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { ET_X, GILZA, GL_OS, KAL_W, KAL_X, SKOK, SZER_W, WN, tor, torKalki, type Drukarka, type Wersja, type Wstega } from './model'
import { M, NAW_KAT, ZIEL, ZOLTE, cien, ekranPoWlaczeniu, haslo, oknoSlowa, otwarta, panel, przesunTasme, samaGlowica, scenaKoncowa, startPrzyciskiem, trzymaj, utworzFilm, zalane, type Budowa, type Koniec, type St } from './Zestaw'

// Białe pionowe linie na etykietach ZT610 i ZT620: punkt głowicy, który nie grzeje.
// Motyw: rząd punktów grzejnych (poziomo) i biała linia (pionowo), którą zostawia jeden z nich. Kamera jedzie wzdłuż linii po etykietach
// aż do głowicy i wzdłuż rzędu punktów aż do tego, który nie grzeje. Sceny z głowicą otwierają się z rzędu (poziomo), sceny z wydrukiem z linii (pionowo).
// Test z przyciskiem PAUSE: 15 etykiet wylatuje na podłogę. Scena 8: linia na wstędze się kończy (zielone zalanie, GOTOWE);
// scena 9: linia wraca zawsze w tym samym miejscu, punkt jest spalony, nowa głowica.
// Cały mechanizm siedzi w grupie d.srodek: RY, RZ (i patyczek, wstęgi, głowica) są w jej układzie, do kamer i podpisów idą przez M().

// ───────────────────────── głowica: rząd punktów ─────────────────────────

/** głowica otwarta (rad) */
const KAT = -NAW_KAT
/** linia druku na najniższej krawędzi brązowego paska, w układzie głowicy (oś obrotu GL_OS) */
const PY = 28.628 - GL_OS[1]
const PZ = 19.0 - GL_OS[0]
/** rząd punktów przy otwartej głowicy [y, z] (układ mechanizmu) */
const [RY, RZ]: [number, number] = [GL_OS[1] + PY * Math.cos(KAT) - PZ * Math.sin(KAT), GL_OS[0] + PY * Math.sin(KAT) + PZ * Math.cos(KAT)]
/** pierwszy punkt rzędu, odstęp (cm; schemat, w głowicy punkty są jeszcze gęściej) */
const X0P = -2.4
const KROK = 0.08
/** pół szerokości linii na wydruku (cm) */
const POL = 0.05
/** wymiary zależne od modelu: ostatni punkt rzędu, punkt, który nie grzeje, i jego odległość od brzegu etykiety */
const wym = (w: Wersja) => {
  const XL = X0P + (w === 'ZT620' ? 141 : 101) * KROK
  return { SZ: SZER_W[w], X1P: (w === 'ZT620' ? 7.325 : 0) + 9.7, XL, LS: XL - ET_X }
}

// ───────────────────────── własne dodatki do modelu ─────────────────────────

/** etykieta z czarnym pasem, kodem i belką: biała linia jest na niej widoczna od razu (wśród samych kresek kodu ginie) */
const rysujEtykiete = (pelna: boolean, SZER: number) => {
  const SK = SZER > 12 ? 120 : 150
  const [W, HH] = [SZER * SK, SKOK * SK]
  const kn = plotno(W, HH)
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
  c.fillStyle = '#15171A'
  const L = m + 0.35 * SK
  const R = W - L
  if (pelna) {
    c.fillStyle = '#050607'
    c.fillRect(L, 0.45 * SK, R - L, HH - 0.9 * SK)
    return tekstura(kn, true)
  }
  c.fillRect(L, 0.45 * SK, R - L, 1.45 * SK)
  c.fillStyle = '#FBFBF8'
  const f = SZER > 12 ? 1.08 : 0.8
  c.font = `800 ${f * SK}px InterHC, Inter, Arial, sans-serif`
  c.fillText('PALETA 0417', L + 0.3 * SK, (1.175 + 0.363 * f) * SK)
  c.textAlign = 'right'
  c.fillText('A12', R - 0.3 * SK, (1.175 + 0.363 * f) * SK)
  c.fillStyle = '#15171A'
  const KR: number[] = []
  let x = 11
  for (let i = 0; i < 81; i++) KR.push(1 + ((x = (x * 31 + 17) % 101) % 4))
  const j = (R - L) / KR.reduce((a, b) => a + b, 0)
  let u = L
  KR.forEach((g, i) => {
    if (i % 2 === 0) c.fillRect(u, 2.2 * SK, g * j, 1.85 * SK)
    u += g * j
  })
  c.fillRect(L, 4.35 * SK, R - L, 0.5 * SK)
  return tekstura(kn, true)
}
/** własny nadruk na wstędze (mapa materiału wierzchu; Wstega.ustaw przywraca swoją przy następnej klatce) */
const nadruk = (t: Wstega, tx: THREE.Texture) => {
  ;(t as unknown as { matG: THREE.MeshStandardMaterial }).matG.map = tx
}

type Dodane = { et: THREE.Texture; czarna: THREE.Texture; rzad: THREE.InstancedMesh; ile: number; brud: THREE.Mesh; wegiel: THREE.Mesh; nowa: THREE.Group; rzadN: THREE.InstancedMesh; drobne: THREE.Object3D[] }
const DODANE = new WeakMap<Drukarka, Dodane>()
const ZAR = new THREE.Color('#FF9A26')
const ZIMNY = new THREE.Color('#5E3B20')
const MARTWY = new THREE.Color('#0E1012')
/** prowadnik taśmy i oś obrotu na końcu głowicy: bez bocznej płyty wisiałyby w powietrzu, więc przy samej głowicy są schowane */
const luzne = (d: Drukarka) => {
  const w: THREE.Object3D[] = []
  for (const g of d.glowica.children)
    for (const o of g.children) {
      const q = o as THREE.Mesh
      if (!q.isMesh) continue
      q.geometry.computeBoundingBox()
      if (q.geometry.boundingBox!.max.z + q.position.z < 9.9) w.push(o)
    }
  return w
}
const dodane = (d: Drukarka): Dodane => {
  const j = DODANE.get(d)
  if (j) return j
  const { SZ, X1P, XL } = wym(d.wersja)
  const ile = Math.round((X1P - X0P) / KROK) + 1
  // druga, nowa głowica (te same bryły i materiały): bez osadu na pasku, belki z dociskami i bocznej płyty
  const drobne = luzne(d)
  const nowa = d.glowica.clone(true)
  const [A, C]: THREE.Object3D[][] = [[], []]
  d.glowica.traverse((o) => void A.push(o))
  nowa.traverse((o) => void C.push(o))
  A.forEach((o, i) => {
    if (o === d.belka || o === d.plytaG || drobne.includes(o) || ((o as THREE.Mesh).material as THREE.Material | undefined)?.vertexColors) C[i].visible = false
  })
  const rzad = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }), ile)
  rzad.frustumCulled = false
  const m4 = new THREE.Matrix4()
  for (let i = 0; i < ile; i++) {
    rzad.setMatrixAt(i, m4.makeScale(0.029, 0.01, 0.045).setPosition(X0P + i * KROK, PY, PZ))
    rzad.setColorAt(i, ZIMNY)
  }
  const brud = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16), new THREE.MeshStandardMaterial({ color: '#0B0A09', roughness: 0.95 }))
  brud.scale.set(0.085, 0.026, 0.15)
  brud.position.set(XL + 0.01, PY, PZ + 0.02)
  brud.rotation.y = 0.5
  const wegiel = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 10, 40), new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }))
  wegiel.rotation.x = Math.PI / 2
  wegiel.position.set(XL, PY - 0.01, PZ)
  d.glowica.add(rzad, brud, wegiel)
  const rzadN = rzad.clone()
  nowa.add(rzadN)
  d.srodek.add(nowa)
  const n: Dodane = { et: rysujEtykiete(false, SZ), czarna: rysujEtykiete(true, SZ), rzad, ile, brud, wegiel, nowa, rzadN, drobne }
  const zeruj = () => {
    for (const t of d.tasmy) t.martwe()
    rzad.visible = brud.visible = wegiel.visible = nowa.visible = false
    for (const o of drobne) o.visible = true
  }
  zeruj()
  d.poZeruj.push(zeruj)
  DODANE.set(d, n)
  return n
}
/** sama podniesiona głowica, bez wiszących drobiazgów */
const gola = (d: Drukarka) => {
  samaGlowica(d, KAT)
  for (const o of dodane(d).drobne) o.visible = false
}
/** rząd punktów: moc(x) = jak mocno grzeje punkt w miejscu x (cm); ten z linii nie grzeje, dopóki chory */
const punkty = (d: Drukarka, moc: (x: number) => number, chory = true, rzad = dodane(d).rzad) => {
  const { ile } = dodane(d)
  const { XL } = wym(d.wersja)
  rzad.visible = true
  const c = new THREE.Color()
  for (let i = 0; i < ile; i++) {
    const x = X0P + i * KROK
    rzad.setColorAt(i, chory && Math.abs(x - XL) < KROK / 2 ? MARTWY : c.copy(ZIMNY).lerp(ZAR, clamp01(moc(x))))
  }
  rzad.instanceColor!.needsUpdate = true
}
/** rytm grzania podczas druku */
const druk = (t: number, x: number) => 0.86 + 0.14 * Math.sin(t * 40 + x * 9)

/** patyczek: czubek w punkcie p, trzonek w stronę v (układ mechanizmu) */
const Z_OS = new THREE.Vector3(0, 0, 1)
const patyk = (d: Drukarka, p: V3, v: V3) => {
  d.patyczek.visible = true
  d.patyczek.position.set(...p)
  d.patyczek.quaternion.setFromUnitVectors(Z_OS, new THREE.Vector3(...v).normalize())
}
/** klej na wałku na lewo od x (odwrotnie niż d.brudnyWalek): patyczek wraca od prawej do lewej */
const brudWalkaZLewej = (d: Drukarka, x: number) => {
  d.brudnyWalek(null)
  const b = (d as unknown as { brudW?: { m: THREE.Mesh; t: THREE.Texture; a: number; b: number } }).brudW
  if (!b) return
  const xb = Math.max(b.a, Math.min(b.b, x))
  b.m.visible = xb - b.a > 0.02
  b.m.position.x = b.a
  b.m.scale.x = Math.max(0.001, xb - b.a)
  b.t.repeat.set(1, (xb - b.a) / (b.b - b.a))
  b.t.offset.set(0, 0)
}

// ───────────────────────── długa wstęga: z krawędzi odrywania na podłogę i na widza ─────────────────────────

const WSTEGA = (() => {
  const D = 0.1
  const R = 4.5
  const POD = 0.06 - WN.y // podłoga w układzie mechanizmu
  let [z, y] = tor(0)
  let a = -0.05
  let dol = false
  const P: [number, number][] = [[z, y]]
  for (let i = 0; i < 1100; i++) {
    const u = i * D
    if (!dol && y - POD <= R * (1 - Math.cos(a)) + 0.02) dol = true
    a = dol ? Math.min(0, a + D / R) : Math.max(-1.42, -0.05 - 0.07 * u - 0.006 * u * u)
    z += Math.cos(a) * D
    y = Math.max(POD, y + Math.sin(a) * D)
    P.push([z, y])
  }
  return P
})()
const tor2 = (s: number): [number, number] => {
  if (s <= 0) return tor(s)
  const i = Math.min(WSTEGA.length - 2, Math.floor(s * 10))
  const f = s * 10 - i
  return [lerp(WSTEGA[i][0], WSTEGA[i + 1][0], f), lerp(WSTEGA[i][1], WSTEGA[i + 1][1], f)]
}
const S_KON = 88
/** ile cm wstęgi jest między krawędzią odrywania a miejscem z (w świecie) na podłodze */
const sPodlogi = (z: number) => {
  const i = WSTEGA.findIndex(([a, y], n) => n > 150 && y < 0.1 && a + WN.z >= z)
  return i < 0 ? S_KON : i / 10
}
/**
 * wstęga po posuwie p; gr = miejsce (cm od krawędzi), od którego dalej są starsze etykiety z linią (−9 = linia na całej wstędze);
 * kon = koniec wstęgi (rośnie, gdy pierwsza etykieta dopiero wychodzi)
 */
const dluga = (d: Drukarka, p: number, gr = -9, pol = POL, kon = S_KON) => {
  const { et } = dodane(d)
  const { LS, SZ } = wym(d.wersja)
  d.etykiety({ posuw: p, wystaje: Math.min(1, kon) })
  const g = Math.max(-1.4, Math.min(kon, gr))
  d.wydruk.ustaw(-1.4, g > -1.39 ? g : kon, tor2, ET_X, p, 'druk', SZ)
  nadruk(d.wydruk, et)
  d.wydruk.martwe(gr < -1.39 ? [LS] : [], pol)
  if (g > -1.39 && g < kon - 0.1) {
    d.tasmy[0].ustaw(g, kon, tor2, ET_X, p, 'druk', SZ)
    nadruk(d.tasmy[0], et)
    d.tasmy[0].martwe([LS], pol)
  }
}
/** linia w kadrze ogólnym ma mieć ok. 2 px: im dalej kamera, tym szersza na wydruku */
const polDla = (dl: number) => POL * (1 + 0.6 * k(dl, 40, 110, (v) => v))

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

const linie = (B: Budowa): Koniec => {
  const { T, H } = B
  const { W } = H
  const S = (n: number) => B.S(n)
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  const { X1P, XL, LS, SZ } = wym(H.w)
  // ZT620 jest szersza: kadry ogólne z większej odległości i z celem na środku bryły, kadry całej głowicy jeszcze dalej
  const F = H.z620 ? 1.13 : 1
  const G = H.z620 ? 1.42 : 1
  const P = W / 2
  /** środek głowicy, wałka i taśmy w poprzek; prawy koniec drogi patyczka */
  const XS = 3.6 + P
  const XK = 10.1 + W
  /** punkt, który nie grzeje, i środek rzędu, w świecie */
  const PUNKT: V3 = M(XL, RY, RZ)
  const [, YR, ZR] = PUNKT
  /** kamera na linii: w kadrze stoi ona zawsze w środkowej kolumnie */
  const jazda = (t: number, K: Kl[]) => lot(t, K, { dryf: 0 })
  /** światło na spód głowicy: klucz z przodu i trochę z dołu, reszta jak w serii */
  const odSpodu = (c: Kadr): Ustawienia => jasno({ ...cien(c), podloga: false, klucz: [10 + P, 10, 46], cienR: 12 + P, cienCel: [XS, YR, ZR], niebo: 1.5, otoczenie: 0.6 })

  // ═════ 1. Jazda wzdłuż linii: po etykietach na podłodze, w górę po wstędze, aż do wylotu; alarm ═════
  const ALARM = T(1, 'etykietach') + 0.14
  const WYLOT: V3 = [XL, 28.8, 19.9]
  const U = H.z620 ? 1.25 : 1 // szersza etykieta: kamera trochę dalej
  const k1: Kl[] = [
    { t: 0, az: 0, el: 46, d: 13 * U, cel: [XL, 0, 66], fov: 34 },
    { t: 0.7, az: 0, el: 38, d: 15 * U, cel: [XL, 0.2, 56], fov: 34 },
    { t: 1.4, az: 0, el: 30, d: 21 * U, cel: [XL, 3, 38], fov: 34 },
    { t: 2.05, az: 0, el: 16, d: 25 * U, cel: [XL, 15, 27], fov: 34 },
    { t: ALARM, az: 0, el: 9, d: 17 * U, cel: [XL, 27.6, 21], fov: 34 },
    { t: ALARM + 0.4, az: 0, el: 8, d: 15 * U, cel: [XL, 28.6, 20], fov: 34 },
  ]
  const P1 = (t: number) => 30 + 9 * t
  const zielony: St[] = ['g', null, null, null, null]
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      const c = jazda(t, k1)
      panel(d, zielony)
      dluga(d, P1(t))
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  const k1b: Kl[] = [
    { t: ALARM, az: -5, el: 6, d: 114 * F, cel: [P, 24.7, 0], fov: 28 },
    { t: s2 + 0.3, az: 2, el: 6, d: 119 * F, cel: [P, 24.7, 0], fov: 28 },
  ]
  const s1 = haslo({ tx: 'BIAŁE LINIE', ref: lot(ALARM + 0.8, k1b, { dryf: 0 }), szer: 0.8 })
  const W1 = ALARM + 0.28
  B.ujecie({
    od: ALARM,
    krag: { p: WYLOT, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k1b)
      panel(d, zielony)
      dluga(d, P1(t), -9, polDla(110) * F)
      s1(d, c, oknoSlowa(t, W1, s2 - 0.08), '#FFFFFF', { dy: -0.9 * (1 - k(t, W1, W1 + 0.26, OUT)) })
      return { kadr: c, ust: czerwono(cien(c)) }
    },
  })
  B.dz('druk', 0, 0.45, { dl: ALARM - 0.1 })
  B.dz('szum', 1.3, 0.45)
  B.dz('uderzenie', W1, 1)

  // ═════ 2. Jazda wzdłuż rzędu punktów: zapalają się przed kamerą, jeden zostaje ciemny; pod nim rośnie biała linia ═════
  const rze = T(2, 'rzędem')
  const set = T(2, 'setek')
  const bia = T(2, 'biała')
  const pkt = T(2, 'punkt')
  const nie = T(2, 'nie')
  const bru = T(3, 'brudny')
  const ODT = T(3, 'podnieś') - 0.1
  const k2: Kl[] = [
    { t: s2 - 0.1, az: 0, el: -30, d: 6.4, cel: [-1.7, YR, ZR], fov: 28 },
    { t: rze - 0.3, az: 0, el: -28, d: 4.6, cel: [-1.0, YR, ZR], fov: 28 },
    { t: set + 0.2, az: 0, el: -28, d: 3.8, cel: [XL - 4.2, YR, ZR], fov: 28 },
    { t: bia - 0.1, az: 0, el: -28, d: 3.8, cel: [XL, YR - 0.05, ZR], fov: 28 },
    { t: pkt - 0.1, az: 0, el: -14, d: 21 * G, cel: [H.z620 ? XS : XL - 1.6, YR - 2.9 * G, ZR], fov: 28 },
    { t: pkt + 0.25, az: 0, el: -14, d: 20 * G, cel: [H.z620 ? XS + 0.4 : XL - 1.4, YR - 2.7 * G, ZR], fov: 28 },
    { t: nie + 0.25, az: 0, el: -26, d: 5.4, cel: [XL, YR - 0.42, ZR], fov: 28 },
    { t: s3 + 0.1, az: 0, el: -28, d: 4.9, cel: [XL, YR - 0.25, ZR], fov: 28 },
    { t: bru, az: 0, el: -34, d: 2.6, cel: [XL, YR - 0.03, ZR], fov: 28 },
    { t: ODT + 0.4, az: 0, el: -36, d: 2.3, cel: [XL, YR - 0.02, ZR], fov: 28 },
  ]
  const DL = (t: number) => wysun(t, bia - 0.2, nie + 0.3, 14.2)
  const spadl = (t: number) => 34 * k(t, s3 - 0.12, s3 + 0.36, IN)
  const front = (t: number) => jazda(t, k2).cel[0] + 0.9
  B.ujecie({
    od: s2 - 0.08,
    sc: zRzedu(s2 - 0.08, 470),
    poza: (d, t) => {
      const c = jazda(t, k2)
      gola(d)
      dodane(d).brud.visible = true
      d.brud(-9)
      const f = t < bia ? front(t) : 30
      const gas = 1 - 0.72 * k(t, s3 + 0.1, s3 + 0.5)
      punkty(d, (x) => gas * k(f - x, 0, 0.6, (v) => v) * druk(t, x))
      const L = DL(t)
      const y0 = spadl(t)
      if (L > 0.1 && y0 < 33) {
        d.tasmy[0].ustaw(0, L, (s) => [RZ + 0.04, RY - 0.02 - y0 - s], ET_X, L + 0.2, 'kod', SZ)
        nadruk(d.tasmy[0], dodane(d).czarna)
        d.tasmy[0].martwe([LS], POL)
      }
      return { kadr: c, ust: odSpodu(c) }
    },
  })
  B.napis('rząd małych punktów', rze + 0.02, bia - 0.05)
  B.podpis('nie grzeje', PUNKT, nie - 0.02, s3 - 0.02, -430, -190)
  B.podpis('brud', PUNKT, bru - 0.04, ODT - 0.06, -330, 230)
  B.dz('szum', s2 - 0.04, 0.45)
  B.dz('prad', rze - 0.2, 0.4)
  B.dz('druk', bia - 0.2, 0.4, { dl: nie - bia + 0.3 })
  B.dz('lampka', nie, 0.8)
  B.dz('wysun', s3 + 0.1, 0.45)
  B.dz('dotyk', bru, 0.7)

  // ═════ 3b–5. Jedno ujęcie: pokrywa, dźwignia, taśma i etykiety na bok, metalowa rama, głowica od spodu, patyczek tam, wałek z powrotem ═════
  const pok = T(3, 'pokrywę')
  const obr = T(3, 'obróć')
  const gorD = T(3, 'góry')
  const wyj = T(3, 'wyjmij')
  const tas = T(3, 'taśmę')
  const ety = T(3, 'etykiety')
  const dot = T(4, 'dotknij')
  const met = T(4, 'metalowej')
  const lad = T(4, 'ładunek')
  const rak = T(4, 'rąk')
  const glo = T(4, 'głowicę')
  const pat = T(5, 'patyczkiem')
  const alk = T(5, 'alkoholem')
  const bra = T(5, 'brązowy')
  const odk = T(5, 'od')
  const CA = T(5, 'przetrzyj') - 0.05
  const CB = T(5, 'końca', 2) + 0.3
  const wal = T(5, 'wałek')
  const WA = T(5, 'wyczyść') + 0.24
  const WB = s6 - 0.04
  /** trzonek patyczka przy głowicy: w dół, do przodu i w prawo, nad listwą odrywania; przy prawej płycie odchyla się w lewo */
  const wBokT = (x: number) => lerp(0.5, -0.22, k(x, 4 + W, 8.8 + W, (v) => v * v * (3 - 2 * v)))
  const trzon = (x: number): V3 => [wBokT(x), -0.6, 0.62]
  /** patyczek po rzędzie od lewego do prawego końca */
  const xWaty = (t: number) => lerp(-2.75, XK, k(t, CA, CB, Easing.bezier(0.4, 0.06, 0.6, 0.94)))
  /** i z powrotem po wałku */
  const xWalka = (t: number) => lerp(9.3 + W, -1.7, k(t, WA, WB, Easing.bezier(0.35, 0.05, 0.6, 0.95)))
  /** chromowana oś w bocznej płycie mechanizmu: tam dłoń dotyka metalu */
  const RAMA: V3 = M(11.62 + W, 27.7, 19.0)
  const k3: Kl[] = [
    { t: ODT, az: -16, el: 7, d: 104 * F, cel: [P, 24, 2], fov: 28 },
    { t: pok + 0.3, az: 12, el: 11, d: 92 * F, cel: [2 + P, 25.6, 4], fov: 28 },
    { t: obr + 0.3, az: 40, el: 10, d: 56 * F, cel: [6 + P * 1.4, 30, 10.4], fov: 28 },
    { t: gorD + 0.2, az: 46, el: 11, d: 52 * F, cel: [6.4 + P * 1.4, 30.4, 10.4], fov: 28 },
    { t: tas + 0.2, az: 48, el: 14, d: 60 * F, cel: [6 + P * 1.4, 28.8, 7.4], fov: 28 },
    { t: s4, az: 50, el: 11, d: 50 * F, cel: [7 + P * 1.7, 28.4, 10.4], fov: 28 },
    { t: met + 0.1, az: 56, el: 7, d: 31, cel: [8.4 + W, 28.4, 15.2], fov: 28 },
    { t: lad, az: 52, el: 3, d: 29, cel: [8.0 + W, 28.8, 16], fov: 28 },
    { t: rak + 0.25, az: 28, el: -12, d: 25 * G, cel: [5 + P, 30, 17.8], fov: 28 },
    { t: glo, az: 10, el: -22, d: 21.5 * G, cel: [3.8 + P, 30.2, 18.4], fov: 28 },
    { t: pat, az: 2, el: -27, d: 17.5, cel: [0.8, 30.3, 18.4], fov: 28 },
    { t: CA, az: -3, el: -30, d: 12.6, cel: [-0.6, 30.2, 18.4], fov: 28 },
    // równo z patyczkiem wzdłuż paska
    ...[0.3, 0.5, 0.7, 0.88].map((u): Kl => {
      const t = lerp(CA, CB, u)
      return { t, az: lerp(-3, 6, u), el: -30, d: 11.4, cel: [Math.max(-0.6, Math.min(8.6 + W, xWaty(t) - 0.7)), 30.15, 18.4], fov: 28 }
    }),
    { t: WA + 0.02, az: 10, el: 22, d: 18, cel: [7.2 + W, 28.7, 18.8], fov: 28 },
    { t: lerp(WA, WB, 0.5), az: 4, el: 30, d: 17.5, cel: [4.4 + P, 28.5, 18.8], fov: 28 },
    { t: s6 + 0.3, az: -4, el: 29, d: 18.5, cel: [0.9, 28.5, 18.8], fov: 28 },
  ]
  const poza3 = (d: Drukarka, t: number) => {
    const c = lot(t, k3)
    d.otworz(k(t, ODT + 0.1, pok + 0.42, IOQ))
    const o = k(t, obr + 0.04, gorD + 0.12, IO)
    otwarta(d, o)
    panel(d, zielony)
    const wt = k(t, wyj + 0.08, tas + 0.42, IN)
    if (wt < 1) {
      d.barwiaca({ kat: NAW_KAT * o })
      przesunTasme(d, (60 + W) * wt)
    }
    // koniec etykiet cofa się spod głowicy, potem rolka zjeżdża w prawo przez otwarte drzwi
    const cof = k(t, tas + 0.05, ety, IO)
    const we = k(t, ety - 0.04, ety + 0.56, IN)
    if (we < 1) {
      const w = lerp(3.4, -14, cof)
      d.etykiety({ posuw: 10.8 + w - 3.4, wystaje: w, bok: (70 + W) * we, ugiecie: 0.8 })
      nadruk(d.wydruk, dodane(d).et)
      d.wydruk.martwe([LS], POL)
      // prowadnica należy do drukarki: zostaje na miejscu
      d.prowadnica.position.x = ET_X + d.SZ
    } else {
      d.tasma.g.visible = d.wydruk.g.visible = false
      d.rolka.visible = false
    }
    // brud na pasku i na punkcie znika za patyczkiem
    const x = xWaty(t)
    d.brud(t < CA ? -9 : x)
    dodane(d).brud.visible = x < XL
    punkty(d, (v) => 0.62 * k(x - v, 0.1, 0.7), x < XL)
    // jeden patyczek przez całe ujęcie: wjeżdża, idzie po pasku, łukiem schodzi na wałek i wraca po nim
    brudWalkaZLewej(d, t < WA ? 99 : xWalka(t))
    if (t > pat - 0.1) {
      const dr = Math.sin(t * 34) * k(t, CA, CA + 0.2) * (1 - k(t, CB - 0.1, CB))
      const wej = 1 - k(t, pat - 0.1, pat + 1.15, Easing.out(Easing.poly(2.6)))
      const pr = k(t, WA, WA + 0.2)
      const od = 1.12 + 0.05 * Math.sin(t * 31) * pr
      const [, wy, wz] = d.WALEK
      const A: V3 = [x + 1.6 * wej + 0.06 * dr, RY - 0.38 - 8 * wej, RZ + 0.1 + 10 * wej + 0.05 * dr]
      const N: V3 = [xWalka(t) + 0.2 * Math.sin(t * 23) * pr, wy + od * Math.sin(0.95), wz + od * Math.cos(0.95)]
      const u = k(t, CB, WA, IO)
      const luk = Math.sin(Math.PI * u)
      const m = (i: number) => lerp(A[i], N[i], u)
      patyk(d, [m(0) + 1.4 * luk, m(1), m(2) + 3 * luk], [lerp(wBokT(x), 0.04 + 0.4 * k(t, WA, WB, (v) => v), u) + 0.6 * luk, lerp(-0.6, 0.6, u), 0.64])
    }
    d.walek.rotation.x += 2.6 * Math.max(0, t - WA)
    // przy głowicy światło i obszar cieni stoją w miejscu (szew cienia nie jeździ po blasze za kamerą)
    const u = k(t, rak, glo)
    const ci = cien(c)
    const stoi = (a: number, i: number) => lerp(a, [XS, 30, 18.4][i], u)
    return {
      kadr: c,
      ust: jasno({
        ...ci,
        cienCel: ci.cienCel!.map(stoi) as V3,
        cienR: lerp(ci.cienR!, 17 + P, u),
        klucz: [lerp(26, 10 + P, u), lerp(44, 12, u * (1 - k(t, CB, WA + 0.2))), lerp(30, 46, u)],
      }),
    }
  }
  B.ujecie({ od: ODT, krag: { p: PUNKT, dl: 0.36 }, poza: poza3 })
  B.napis('dźwignia do góry', obr + 0.02, wyj - 0.06)
  B.napis('wyjmij taśmę i etykiety', wyj + 0.04, s4 - 0.05)
  B.podpis('metalowa rama', RAMA, met - 0.04, lad - 0.1, -430, -250)
  B.napis('ładunek szkodzi głowicy', lad + 0.12, s5 - 0.02)
  B.dz('szum', ODT + 0.04, 0.4)
  B.dz('pokrywa', pok + 0.1, 0.8)
  B.dz('dzwignia', gorD - 0.1, 0.9)
  B.dz('wysun', tas, 0.6)
  B.dz('nasun', ety + 0.2, 0.7)
  B.dz('dotyk', dot + 0.3, 0.9)
  B.dz('prad', rak, 0.6)
  B.dz('lampka', glo, 1)
  B.dz('szum', lad + 0.2, 0.35)
  // dotknięcie ramy: żółte kręgi; potem ładunek przebiega wzdłuż rzędu punktów i zostawia czerwony ślad
  const KR: [number, number] = [rak + 0.1, glo + 0.12]
  B.N.push({
    od: dot,
    doo: s5 + 0.1,
    el: (t, c) => {
      const [x, y] = naEkran(c, RAMA)
      const fala = (a: number, i: number) => ({ r: 14 + 150 * k(t, a + i * 0.16, a + 0.62 + i * 0.16, OUT), o: t > a + i * 0.16 ? 1 - k(t, a + 0.25 + i * 0.16, a + 0.62 + i * 0.16) : 0 })
      const u = k(t, KR[0], KR[1], (v) => v)
      const ga = 1 - k(t, KR[1] + 0.1, KR[1] + 0.5)
      const kr = Math.floor(t * 24)
      const los = (i: number) => {
        const s = Math.sin(i * 91.7 + kr * 47.3) * 4375.5
        return (s - Math.floor(s)) * 2 - 1
      }
      const n = 22
      const ile = Math.max(1, Math.round(n * u))
      const Q = Array.from({ length: ile + 1 }, (_, i) => {
        const [a, b] = naEkran(c, [lerp(X1P + 0.6, X0P, i / n), YR - 0.05, ZR])
        return `${a.toFixed(1)} ${(b + (i ? 26 * (i % 2 ? 1 : -1) * (0.6 + 0.4 * los(i)) : 0)).toFixed(1)}`
      })
      const [gx, gy] = naEkran(c, [XS, YR, ZR])
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          {[0, 1].map((i) => <circle key={i} cx={x} cy={y} r={fala(dot + 0.3, i).r} fill="none" stroke={ZOLTE} strokeWidth={9} opacity={fala(dot + 0.3, i).o} />)}
          {[0, 1].map((i) => <circle key={`m${i}`} cx={x} cy={y} r={fala(met + 0.3, i).r} fill="none" stroke={ZOLTE} strokeWidth={9} opacity={fala(met + 0.3, i).o} />)}
          {u > 0 && ga > 0 && <polyline points={Q.join(' ')} fill="none" stroke={ZOLTE} strokeWidth={9} strokeLinejoin="miter" opacity={ga} />}
          {[0, 1].map((i) => <ellipse key={`g${i}`} cx={gx} cy={gy} rx={fala(glo + 0.1, i).r * 4.4} ry={fala(glo + 0.1, i).r * 0.8} fill="none" stroke={CZERW} strokeWidth={11} opacity={fala(glo + 0.1, i).o} />)}
        </svg>
      )
    },
  })
  B.napis('alkohol izopropylowy 99,7%', alk - 0.1, bra - 0.1)
  B.napis('od końca do końca', odk - 0.04, WA - 0.3)
  B.napis('wałek też', WA - 0.12, s6 - 0.05)
  let MIJA = CA
  while (xWaty(MIJA) < XL) MIJA += 1 / 240
  B.dz('wysun', CA + 0.2, 0.5)
  B.dz('syk', CA + 0.7, 0.35)
  B.dz('klik', MIJA, 0.8)
  B.dz('wysun', WA + 0.1, 0.45)
  B.dz('pokretlo', wal - 0.1, 0.5)

  // ═════ 6. Taśma barwiąca: fałda biegnie w dół i przechodzi w puste pasy na wydruku ═════
  const obe = T(6, 'taśmę')
  const pom = T(6, 'pomarszczona')
  const zos = T(6, 'zostawia')
  const pus = T(6, 'puste')
  const X6 = KAL_X + KAL_W[H.w] / 2
  /** miejsce toru taśmy tuż nad dolną krawędzią srebrnej blachy głowicy */
  const S_BL = torKalki(3.6, GILZA + 0.12).druk + 1.9
  const k6: Kl[] = [
    { t: s6 - 0.1, az: -20, el: 14, d: 34 * G, cel: [X6, 33.6, 17.3], fov: 28 },
    { t: obe + 0.3, az: -8, el: 10, d: 27 * G, cel: [X6, 34.4, 18.8], fov: 28 },
    { t: pom + 0.35, az: 5, el: 6, d: 24 * G, cel: [X6, 33.8, 19.3], fov: 28 },
    { t: pus, az: 9, el: 8, d: 25 * G, cel: [X6, 26.8, 21.3], fov: 28 },
    { t: s7 + 0.3, az: 13, el: 12, d: 27 * G, cel: [X6, 24.8, 22.3], fov: 28 },
  ]
  const P6 = (t: number) => 20 + 1.2 * Math.max(0, t - s6) + wysun(t, pom + 0.15, s7 + 0.3, 21)
  const FALD = P6(pom + 0.3)
  B.ujecie({
    od: s6 - 0.06,
    krag: { p: M(XS - 0.6, 28.5, 19.4), dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k6)
      d.otworz(1)
      panel(d, zielony)
      const p = P6(t)
      // fałdy zaczynają się dopiero nad blachą głowicy i odstają do przodu, żeby taśma w nią nie wchodziła
      const m = 0.04 + 0.96 * k(t, pom - 0.12, pom + 0.55, IO)
      d.barwiaca({ posuw: p, zm: (s) => m * k(s, S_BL, S_BL + 3, IO), zwis: (_, s) => -0.42 * m * k(s, S_BL, S_BL + 1.4, IO) * (1 - k(s, S_BL + 6, S_BL + 8.4, IO)) })
      d.etykiety({ posuw: p, wystaje: 15, ugiecie: 0.85 })
      nadruk(d.wydruk, dodane(d).et)
      d.wydruk.kreski(1, 1.9, FALD)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.podpis('taśma barwiąca', [X6 - 2.6, 35.2, 19.9], obe - 0.04, pom - 0.12, -420, -170)
  B.napis('fałdy na taśmie', pom - 0.04, zos - 0.08)
  B.napis('puste pasy na druku', pus - 0.08, s7 - 0.12)
  B.dz('szum', s6, 0.35)
  B.dz('marszcz', pom + 0.1, 0.8)
  B.dz('druk', pom + 0.15, 0.4, { dl: s7 - pom - 0.2 })

  // ═════ 7. Test z przyciskiem PAUSE: wyłącz, przytrzymaj, włącz; drukarka wyrzuca 15 etykiet aż na podłogę ═════
  const wylP = T(7, 'wyłącz') + 0.1
  const prz = T(7, 'przytrzymaj')
  const WL = T(7, 'włącz') + 0.12
  const wyd = T(7, 'wydrukuje')
  const pie = T(7, 'piętnaście')
  const POLOWA = WL + 0.4
  const GAS = POLOWA + 0.02 // gaśnie pierwsza dioda (PAUSE)
  const PUSC = GAS + 0.24
  const ZGOT = s8 - 0.22
  const { poza: gora } = startPrzyciskiem(B, { a: s7 - 0.06, b: POLOWA, wyl: wylP, hold: prz + 0.1, wl: WL, pusc: PUSC, guz: [0], krag: { p: [X6, 25, 22.3], dl: 0.38 } })
  const k7: Kl[] = [
    { t: POLOWA, az: 5, el: 5, d: 59, cel: [-8.6, 24, 24.2], fov: 28 },
    { t: PUSC, az: 8, el: 5, d: 50, cel: [-5.4, 24.4, 24], fov: 28 },
    { t: pie, az: 14, el: 14, d: 66 * F, cel: [2.6 + P, 19, 26], fov: 28 },
    { t: s8 + 0.2, az: 10, el: 20, d: 92 * F, cel: [3 + P, 12, 34], fov: 28 },
  ]
  const [D0, D1] = [wyd + 0.02, s8 + 0.02]
  const P7 = (t: number) => wysun(t, D0, D1, 15 * SKOK)
  // ramka wokół PAUSE idzie za tą samą kamerą co obraz: najpierw podzielony kadr, potem odjazd
  for (const r of B.R) r.poza = (d, t) => (t < POLOWA ? gora(d, t) : { ...gora(d, t), kadr: lot(t, k7, { dryf: 1 }) })
  B.ujecie({
    od: POLOWA,
    poza: (d, t) => {
      gora(d, t)
      const c = lot(t, k7, { dryf: 1 })
      // po włączeniu STATUS zielony, pozostałe żółte; pierwsza gaśnie PAUSE, tuż po niej reszta
      const st: St[] = t < GAS ? ['g', 'y', 'y', 'y', 'y'] : t < GAS + 0.34 ? ['g', null, 'y', 'y', 'y'] : zielony
      panel(d, st)
      ekranPoWlaczeniu(d, t - WL)
      d.wcisnij(0, trzymaj(t, prz + 0.1, PUSC))
      const p = P7(t)
      if (p > 0.01) dluga(d, p + 0.4, -9, POL * 1.3, 0.4 + p)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.napis('test druku', T(7, 'test') - 0.12, wylP - 0.1, { x: 1440, y: 20, rozm: 56 })
  B.napis('wyłącz', wylP - 0.12, prz - 0.1, { x: 480, y: 20, rozm: 56 })
  B.napis('przytrzymaj PAUSE', prz - 0.04, POLOWA - 0.3, { x: 1440, y: 20, rozm: 56 })
  B.napis('włącz', WL - 0.14, POLOWA - 0.3, { x: 480, y: 20, rozm: 56 })
  B.L.push({ od: pie - 0.3, doo: s8 - 0.12, x: 1520, y: 80, rozm: 62, halo: '#FFFFFF', grupy: [{ tx: (t) => `test: ${Math.max(1, Math.min(15, Math.ceil(P7(t) / SKOK)))} z 15 etykiet`, od: pie - 0.3 }] })
  B.dz('lampka', GAS, 0.8)
  B.dz('klik', PUSC, 0.8)
  B.dz('druk', D0, 0.5, { dl: s8 - D0 - 0.1, tempo: 1.2 })
  B.dz('szum', D0 + 0.4, 0.4)

  // ═════ 8. Linia się kończy: zielone zalanie i GOTOWE; potem czyszczenie przy nowej rolce taśmy ═════
  const zni = T(8, 'zniknęła')
  const got = T(8, 'gotowe')
  const czy = T(8, 'czyść')
  const rol = T(8, 'nowej')
  const MECH = czy + 0.26
  const k8: Kl[] = [
    { t: ZGOT, az: 0, el: 46, d: 19 * U, cel: [XL, 0, 50], fov: 34 },
    { t: s8 + 0.4, az: 0, el: 42, d: 21 * U, cel: [XL, 0.4, 48], fov: 34 },
    { t: got - 0.06, az: 0, el: 6, d: 115 * F, cel: [P, 24.9, 0], fov: 28 },
    { t: MECH + 0.4, az: 0, el: 6, d: 119 * F, cel: [P, 24.9, 0], fov: 28 },
  ]
  const W8 = got - 0.02
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(got + 0.4, k8, { dryf: 0 }), szer: 0.74 })
  const P8 = (t: number) => 40 + wysun(t, ZGOT - 0.1, s8 + 0.75, 26) + 11 * Math.max(0, t - s8 - 0.65)
  /** koniec linii: tuż po wejściu zieleni mija środek kadru */
  const E8 = P8(s8 + 0.24) - sPodlogi(51)
  B.ujecie({
    od: ZGOT,
    krag: { p: [XL, 14, 26], dl: 0.36 },
    poza: (d, t) => {
      const c = jazda(t, k8)
      panel(d, zielony)
      dluga(d, P8(t), P8(t) - E8)
      s8w(d, c, oknoSlowa(t, W8, MECH), '#FFFFFF', { dy: -0.9 * (1 - k(t, W8, W8 + 0.26, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, cien(c)) }
    },
  })
  B.napis('linii nie ma', zni - 0.14, got - 0.22, { x: 1600 })
  B.dz('lampka', ZGOT + 0.06, 0.9)
  B.dz('druk', s8 - 0.1, 0.4, { dl: 2 })
  B.dz('uderzenie', W8, 1)
  const k8b: Kl[] = [
    { t: MECH, az: 4, el: -8, d: 27 * G, cel: [2.6 + P, 30.6, 17.9], fov: 28 },
    { t: rol - 0.1, az: 26, el: 6, d: 46 * F, cel: [4.4 + P, 32.4, 9.3], fov: 28 },
    { t: s9 + 0.2, az: 40, el: 10, d: 56 * F, cel: [5 + P, 32.6, 5.3], fov: 28 },
  ]
  const xW8 = (t: number) => lerp(-2.75, XK, k(t, MECH + 0.14, rol + 0.1, Easing.bezier(0.4, 0.06, 0.6, 0.94)))
  B.ujecie({
    od: MECH,
    krag: { p: M(XS, 28.2, 20.4), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k8b)
      d.otworz(1)
      otwarta(d, 1)
      panel(d, zielony)
      d.tasma.g.visible = d.wydruk.g.visible = false
      d.rolka.visible = false
      const x = xW8(t)
      d.brud(x)
      const wyc = k(t, rol + 0.1, rol + 0.44, IN)
      if (wyc < 1) patyk(d, [x - 5 * wyc, RY - 0.38 + 0.05 * Math.sin(t * 34) - 7 * wyc, RZ + 0.1 + 12 * wyc], trzon(x))
      const w = lerp(46 + W, 0, k(t, rol - 0.06, rol + 0.5, Easing.bezier(0.2, 0, 0.25, 1)))
      d.barwiaca({ folia: false, rolka: t > rol - 0.06, gilza: false, kat: NAW_KAT })
      d.rolkaK.position.x += w
      d.rolkaK.rotation.x += 0.05 * w
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.napis('przy każdej nowej rolce taśmy', T(8, 'przy') - 0.02, s9 - 0.12)
  B.dz('szum', MECH + 0.02, 0.4)
  B.dz('wysun', MECH + 0.4, 0.4)
  B.dz('nasun', rol + 0.3, 0.8)

  // ═════ 9. Linia wraca, zawsze w tym samym miejscu: jazda po etykietach do głowicy; spalony punkt; nowa głowica ═════
  const zaw = T(9, 'zawsze')
  const ten = T(9, 'ten')
  const spa = T(9, 'spalony')
  const wy9 = T(9, 'wymienić')
  const zgl = T(9, 'zgłoś')
  const OTW9 = s9 - 0.14
  const RZD = ten - 0.06
  const k9: Kl[] = [
    { t: OTW9, az: 0, el: 44, d: 17 * U, cel: [XL, 0, 74], fov: 34 },
    { t: zaw, az: 0, el: 40, d: 18 * U, cel: [XL, 0, 62], fov: 34 },
    { t: T(9, 'miejscu') - 0.1, az: 0, el: 34, d: 20 * U, cel: [XL, 1, 40], fov: 34 },
    { t: ten - 0.25, az: 0, el: 16, d: 22 * U, cel: [XL, 16, 26.8], fov: 34 },
    { t: ten + 0.36, az: 0, el: 6, d: 13 * U, cel: [XL, 28.6, 20], fov: 34 },
  ]
  const P9 = (t: number) => 60 + 4 * (t - s9)
  B.ujecie({
    od: OTW9,
    sc: zLinii(OTW9, 960, 0.34),
    poza: (d, t) => {
      const c = jazda(t, k9)
      panel(d, zielony)
      dluga(d, P9(t))
      return { kadr: c, ust: czerwono({ ...cien(c), cien: 0.36 }) }
    },
  })
  B.napis('zawsze w tym samym miejscu', zaw - 0.04, ten - 0.16)
  B.dz('uderzenie', s9 + 0.06, 1)
  B.dz('druk', s9, 0.35, { dl: ten - s9 - 0.1 })
  // czerwona ramka stoi w miejscu, etykiety przejeżdżają pod nią: linia jest zawsze w jej środku
  B.N.push({
    od: zaw - 0.1,
    doo: RZD + 0.2,
    el: (t) => {
      const u = k(t, zaw - 0.1, zaw + 0.3, IOQ)
      const wy = k(t, RZD - 0.16, RZD + 0.04, IN)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - wy }}>
          <rect x={960 - 40} y={230} width={80} height={Math.max(1, 780 * u)} rx={26} fill="none" stroke={CZERW} strokeWidth={11} />
        </svg>
      )
    },
  })
  const ZMIANA = wy9 - 0.02
  const k9b: Kl[] = [
    { t: RZD, az: 0, el: -24, d: 5.4, cel: [XL + 2.4, YR, ZR], fov: 28 },
    { t: spa - 0.02, az: 0, el: -31, d: 2.8, cel: [XL, YR - 0.03, ZR], fov: 28 },
    { t: ZMIANA - 0.36, az: 0, el: -31, d: 2.7, cel: [XL, YR - 0.03, ZR], fov: 28 },
    { t: ZMIANA + 0.14, az: 0, el: -17, d: 27 * G, cel: [XS, YR - 0.1, ZR], fov: 28 },
    { t: zgl + 0.3, az: 0, el: -19, d: 20 * G, cel: [XS, YR + 0.1, ZR], fov: 28 },
  ]
  const WYM: [number, number] = [ZMIANA + 0.02, ZMIANA + 0.74]
  const ODJ = 27 * G
  B.ujecie({
    od: RZD,
    sc: zRzedu(RZD, 540, 0.34),
    poza: (d, t) => {
      const c = jazda(t, k9b)
      gola(d)
      const { wegiel, nowa, rzadN } = dodane(d)
      // stara głowica ze spalonym punktem zjeżdża w prawo, tuż za nią wjeżdża nowa: cały rząd grzeje
      const u = ODJ * k(t, ...WYM, Easing.bezier(0.5, 0, 0.15, 1))
      d.glowica.position.x = u
      punkty(d, (x) => druk(t, x))
      nowa.visible = t > WYM[0]
      nowa.position.set(u - ODJ, GL_OS[1], GL_OS[0])
      nowa.rotation.x = KAT
      punkty(d, (x) => druk(t, x) * k((t - WYM[1] + 0.3) * 34 * G - 2.4, x, x + 0.8), false, rzadN)
      wegiel.visible = t > spa - 0.06
      wegiel.scale.setScalar(Math.max(0.01, lerp(2.6, 1, k(t, spa - 0.06, spa + 0.18, OUT)) * (1 + 0.1 * drga(t, spa + 0.18, 4, 5))))
      return { kadr: c, ust: odSpodu(c) }
    },
  })
  B.podpis('spalony punkt', PUNKT, spa - 0.04, ZMIANA - 0.36, -430, 240)
  B.napis('nowa głowica', wy9 + 0.1, zgl - 0.14)
  B.dz('szum', RZD + 0.04, 0.4)
  B.dz('lampka', spa, 1)
  B.dz('nasun', WYM[0] + 0.3, 0.8)
  B.dz('uderzenie', WYM[1] - 0.12, 0.5)

  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: [XS, YR, ZR] })
  return q
}

export const Zt610BialeLinie = utworzFilm('ZT610', linie)
export const Zt620BialeLinie = utworzFilm('ZT620', linie)
