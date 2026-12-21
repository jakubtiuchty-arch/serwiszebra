import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, clamp01, k, lerp } from '../hc100/wspolne'
import { plotno, tekstura } from '../zt231/model'
import { CZERW, czerwono, jasno, lot, type Kl } from '../zt231/Film'
import type { StanEkranu } from './ekrany'
import { DROGA, ET_X, SKOK, tor, type Drukarka, type Rodzaj, type Teks, type Wstega } from './model'
import { R_EK, R_LISTA, ZIEL, ZOLTE, cien, haslo, lotMenu, odlec, oknoSlowa, scenaKoncowa, tylkoPustka, utworzFilm, wcis, zalane, type Budowa, type Koniec } from './Zestaw'
import type { Poza } from './Zasoby'

// Etykiety z nadrukiem VOID na ZT411 RFID i ZT421 RFID (port zaakceptowanego filmu ZT231R): drukarka nie zapisała chipa.
// Motyw: prześwietlenie. Przez kadr jedzie skośne pasmo, w którym drukarka jest płaskim szkicem, a w etykietach widać chip i antenę.
// Pasmo odsłania każdą następną scenę, staje na tym, o czym mowa (chip, etykiety, moduł RFID), w kalibracji wypełnia cały kadr.
// Etykiety RFID mają 100 mm szerokości w obu wersjach (podkład 10,6 cm), więc chip i antena są takie same; ZT421 jest tylko szersza w prawo.

// ───────────────────────── własne części ─────────────────────────

/** szerokość podkładu etykiet RFID (cm) i środek etykiet w poprzek drukarki */
const SZE = 10.6
const XE = ET_X + SZE / 2
const SK = 200 // px na cm
const PODKLAD = '#E7D9B4'
const VOID = 'void' as Rodzaj

/** etykieta z samym nadrukiem VOID, w układzie taśmy z modelu (jedna przegródka: etykieta z połówkami przerw) */
const voidPlotno = (szer: number) => {
  const c0 = plotno(Math.round(szer * SK), Math.round(SKOK * SK))
  const c = c0.getContext('2d')!
  const [w, h] = [c0.width, c0.height]
  c.fillStyle = PODKLAD
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#FBFBF8'
  c.beginPath()
  c.roundRect(0.2 * SK, 0.15 * SK, w - 0.4 * SK, h - 0.3 * SK, 0.16 * SK)
  c.fill()
  c.fillStyle = '#15171A'
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  c.font = `800 ${3.7 * SK}px InterHC, Inter, Arial, sans-serif`
  const m = c.measureText('VOID')
  c.fillText('VOID', w / 2, h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
  return tekstura(c0, true)
}
/** chip z anteną dipolową (inlay): pętla z chipem i meandry po obu stronach, jak w ZT231R */
const chipPlotno = () => {
  const k0 = plotno(1000, 520)
  const c = k0.getContext('2d')!
  c.strokeStyle = '#B8733A'
  c.lineWidth = 13
  c.lineJoin = 'round'
  const ram = (zn: number) => {
    c.beginPath()
    c.moveTo(500 + zn * 46, 250)
    let x = 500 + zn * 100
    c.lineTo(x, 250)
    for (let i = 0; i < 5; i++) {
      c.lineTo(x, i % 2 ? 360 : 150)
      x += zn * 56
      c.lineTo(x, i % 2 ? 360 : 150)
    }
    c.lineTo(x, 255)
    c.lineTo(500 + zn * 462, 255)
    c.stroke()
    c.fillStyle = '#B8733A'
    c.fillRect(Math.min(500 + zn * 400, 500 + zn * 470), 160, 70, 190)
  }
  ram(1)
  ram(-1)
  c.beginPath()
  c.roundRect(430, 250, 140, 110, 20)
  c.stroke()
  c.fillStyle = '#14171A'
  c.fillRect(472, 222, 56, 56)
  c.fillStyle = '#F5B400'
  c.fillRect(484, 234, 32, 32)
  return tekstura(k0)
}

/** płytka anteny RFID: leży w rynnie pod torem etykiet, tuż za wałkiem (od strony rolki); górna powierzchnia równoległa do żeberek rynny */
const RYN = { z0: 12.6, y0: 14.54, m: 1.52 / 5.2 }
const naPlytce = (z: number, h = 0.1) => RYN.y0 + RYN.m * (z - RYN.z0) + h
const ANT = { x0: -2.2, x1: 9.6, z0: 13.5, z1: 17.15 }
/** środek anteny (na górnej powierzchni płytki) */
const ANT_SR: V3 = [XE, naPlytce((ANT.z0 + ANT.z1) / 2), (ANT.z0 + ANT.z1) / 2]

type Wlasne = {
  kartki: { g: THREE.Group; m: THREE.MeshStandardMaterial; chip: THREE.Mesh }[]
  luzne: THREE.Mesh[]
  chipy: THREE.Mesh[]
  antena: THREE.Group
  fale: THREE.Mesh[]
  teks: { void: THREE.Texture; druk: THREE.Texture }
  glina: (k: number, kol: string) => void
}
const WL = new WeakMap<Drukarka, Wlasne>()
const wlasne = (d: Drukarka): Wlasne => {
  const jest = WL.get(d)
  if (jest) return jest

  // szkic drukarki w paśmie: zwykłe plastikowe i gumowe części szarzeją do jednego koloru; metal, złote części, papier i ekran zostają
  const mat = new Map<THREE.MeshStandardMaterial, THREE.Color>()
  const hsl = { h: 0, s: 0, l: 0 }
  d.g.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
    if (!(o as THREE.Mesh).isMesh || !m || Array.isArray(m) || !m.isMeshStandardMaterial || m.map || m.metalness > 0.5) return
    m.color.getHSL(hsl)
    if (hsl.s > 0.3 && hsl.l > 0.12 && hsl.l < 0.9) return
    mat.set(m, m.color.clone())
  })
  const C = new THREE.Color()
  const glina = (x: number, kol: string) => {
    C.set(kol)
    mat.forEach((k0, m) => m.color.copy(k0).lerp(C, x))
  }

  // tekstury etykiet: VOID dokładane do istniejących rodzajów taśmy (pozostałe rysuje model)
  const wst = [d.tasma, d.wydruk, ...d.tasmy] as unknown as { teks: Teks }[]
  const pierwotne = wst[0].teks
  const voidy = new Map<string, [THREE.Texture, THREE.Texture]>()
  const teksVoid = (szer: number): [THREE.Texture, THREE.Texture] => {
    const kl = szer.toFixed(2)
    let t = voidy.get(kl)
    if (!t) voidy.set(kl, (t = [voidPlotno(szer), pierwotne('puste', szer)[1]]))
    return t
  }
  for (const w of wst) {
    const p = w.teks
    w.teks = (r, szer) => (r === VOID ? teksVoid(szer) : p(r, szer))
  }
  const teks = { void: teksVoid(SZE)[0], druk: pierwotne('druk', SZE)[0] }
  const tyl = teksVoid(SZE)[1]

  const chipT = chipPlotno()
  const chipMat = () => new THREE.MeshBasicMaterial({ map: chipT, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
  const chipGeo = new THREE.PlaneGeometry(9.2, 4.8)

  // oderwane etykiety: sztywne kartki z podkładem (przód z nadrukiem, tył z podkładem), w paśmie widać w nich chip
  const kartGeo = new THREE.PlaneGeometry(SZE, SKOK)
  const kartki = Array.from({ length: 12 }, () => {
    const g = new THREE.Group()
    g.rotation.order = 'YXZ'
    const m = new THREE.MeshStandardMaterial({ map: teks.void, roughness: 0.6, side: THREE.FrontSide })
    const p = new THREE.Mesh(kartGeo, m)
    const t = new THREE.Mesh(kartGeo, new THREE.MeshStandardMaterial({ map: tyl, roughness: 0.62, side: THREE.BackSide }))
    p.castShadow = t.castShadow = true
    const chip = new THREE.Mesh(chipGeo, chipMat())
    chip.position.z = 0.03
    chip.renderOrder = 6
    g.add(p, t, chip)
    g.visible = false
    d.g.add(g)
    return { g, m, chip }
  })

  // luźne etykiety bez podkładu w pustej przestrzeni (scena 3)
  const r = 0.16
  const [a, b] = [(SZE - 0.4) / 2, (SKOK - 0.3) / 2]
  const ksz = new THREE.Shape()
  ksz.moveTo(-a + r, -b).lineTo(a - r, -b).quadraticCurveTo(a, -b, a, -b + r).lineTo(a, b - r).quadraticCurveTo(a, b, a - r, b).lineTo(-a + r, b).quadraticCurveTo(-a, b, -a, b - r).lineTo(-a, -b + r).quadraticCurveTo(-a, -b, -a + r, -b)
  const geo = new THREE.ShapeGeometry(ksz, 8)
  const P = geo.attributes.position
  const U = geo.attributes.uv
  for (let i = 0; i < P.count; i++) U.setXY(i, 0.5 + P.getX(i) / SZE, 0.5 + P.getY(i) / SKOK)
  const luzne = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: teks.druk, roughness: 0.6, side: THREE.DoubleSide }))
    m.castShadow = m.receiveShadow = true
    m.visible = false
    d.g.add(m)
    return m
  })

  // chipy na etykietach w torze i na luźnych etykietach
  const chipy = Array.from({ length: 6 }, () => {
    const m = new THREE.Mesh(chipGeo, chipMat())
    m.renderOrder = 6
    m.visible = false
    d.g.add(m)
    return m
  })

  // antena: płaska ciemna płytka i ścieżka; ścieżkę widać przez etykiety (tylko w paśmie)
  const antena = new THREE.Group()
  {
    const [x0, x1, z0, z1] = [ANT.x0, ANT.x1, ANT.z0, ANT.z1]
    const sh = new THREE.Shape()
    sh.moveTo(x0, z0).lineTo(x1, z0).lineTo(x1, z1).lineTo(x0, z1).closePath()
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.04, bevelSegments: 1 })
    g.rotateX(Math.PI / 2) // kształt leży poziomo (y kształtu → z świata), grubość w dół
    const pl = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#1F5A43', roughness: 0.5 }))
    pl.receiveShadow = true
    // pochylenie jak rynna: obrót wokół osi x przez początek płytki
    const kat = Math.atan(RYN.m)
    const pk = new THREE.Group()
    pk.position.set(0, naPlytce(z0), z0)
    pk.rotation.x = -kat
    pl.position.set(0, 0, -z0)
    pk.add(pl)
    antena.add(pk)
    // ścieżka: prostokątna spirala (jak w ZT231R), przeskalowana na płytkę ZT411
    const po = (x: number, z: number): THREE.Vector3 => {
      const X = -1.6 + ((x + 2.4) * 10.6) / 7.5
      const Z = 13.8 + ((z - 13.6) * 3.0) / 2.1
      return new THREE.Vector3(X, naPlytce(Z, 0.16), Z)
    }
    const sl = [po(-2.4, 13.6), po(-2.4, 15.7), po(5.1, 15.7), po(5.1, 13.9), po(-1.8, 13.9), po(-1.8, 15.2), po(4.5, 15.2), po(4.5, 14.4), po(0, 14.4)]
    const cp = new THREE.CurvePath<THREE.Vector3>()
    for (let i = 0; i < sl.length - 1; i++) cp.add(new THREE.LineCurve3(sl[i], sl[i + 1]))
    const s = new THREE.Mesh(new THREE.TubeGeometry(cp, 300, 0.06, 8), new THREE.MeshBasicMaterial({ color: '#2FA4D8', depthTest: false, transparent: true, toneMapped: false }))
    s.renderOrder = 5
    antena.add(s)
  }
  antena.visible = false
  d.g.add(antena)

  // kręgi fal radiowych
  const fale = Array.from({ length: 4 }, () => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 10, 90), new THREE.MeshBasicMaterial({ color: '#1E86C8', transparent: true, depthWrite: false, toneMapped: false }))
    m.renderOrder = 7
    m.visible = false
    d.g.add(m)
    return m
  })

  const w: Wlasne = { kartki, luzne, chipy, antena, fale, teks, glina }
  d.poZeruj.push(() => {
    glina(0, '#FFFFFF')
    d.ekMat.color.setScalar(1)
    for (const q of kartki) {
      q.g.visible = false
      q.chip.visible = false
    }
    luzne.forEach((m) => {
      m.visible = false
      ;(m.material as THREE.MeshStandardMaterial).color.setScalar(1)
    })
    for (const m of [...chipy, ...fale]) m.visible = false
    chipy.forEach((m) => ((m.material as THREE.MeshBasicMaterial).depthTest = true))
    antena.visible = false
  })
  WL.set(d, w)
  return w
}

/** chip z anteną: środek, obroty jak w three.js, krycie */
const chip = (d: Drukarka, i: number, poz: V3, rot: V3, kryc = 1) => {
  const m = wlasne(d).chipy[i]
  m.visible = kryc > 0.003
  m.position.set(...poz)
  m.rotation.set(...rot)
  const mt = m.material as THREE.MeshBasicMaterial
  mt.opacity = kryc
  mt.depthTest = false
}
/** chip w etykiecie leżącej w miejscu s toru (0 = krawędź odrywania); widać go przez wszystko */
const chipNaTorze = (d: Drukarka, i: number, s: number, ug = 1, kryc = 1) => {
  const [z, y] = tor(s, ug)
  const [z0, y0] = tor(s - 0.4, ug)
  const [z1, y1] = tor(s + 0.4, ug)
  chip(d, i, [XE, y + 0.06, z], [-Math.PI / 2 - Math.atan2(y1 - y0, z1 - z0), 0, 0], kryc)
}
/** rozchodzące się kręgi fal radiowych wokół punktu */
const falowanie = (d: Drukarka, poz: V3, rot: V3, t: number, R: number, kolor: string, kryc = 1, n = 4) =>
  wlasne(d).fale.forEach((m, i) => {
    const f = (((t * 0.8 + i / n) % 1) + 1) % 1
    m.visible = i < n && kryc > 0.003
    m.position.set(...poz)
    m.rotation.set(...rot)
    m.scale.set(0.2 + R * f, 0.2 + R * f, 1 + 2 * f)
    const mt = m.material as THREE.MeshBasicMaterial
    mt.color.set(kolor)
    mt.opacity = kryc * Math.sin(Math.PI * Math.min(1, f * 1.02)) * 0.9
  })

/** środek etykiety nr n (0 = wystająca, 1 = następna w drukarce) na torze, gdy przeszło p cm taśmy */
const srodek = (p: number, n: number) => p - SKOK * (n + 3.5)
/** jedna etykieta VOID wystaje z drukarki, następne są jeszcze puste */
const P2 = 4 * SKOK + 0.1
const etVoid = (d: Drukarka) => {
  wlasne(d)
  d.etykiety({ posuw: P2, wystaje: SKOK + 0.1, druk: VOID, szer: SZE })
  d.tasma.ustaw(-DROGA - 0.6, 0.1, tor, ET_X, P2, 'puste', SZE)
  d.wydruk.ustaw(0.1, SKOK + 0.1, tor, ET_X, P2, VOID, SZE)
}
const punkt = (s: number, x = XE, ug = 1): V3 => {
  const [z, y] = tor(s, ug)
  return [x, y + 0.05, z]
}
/** wisząca etykieta tuż przed oderwaniem: środek i nachylenie (od krawędzi odrywania w stronę końca) */
const WIS = (() => {
  const [a, b, c] = [tor(0), tor(SKOK - 0.1), tor(SKOK / 2 - 0.05)]
  return { kat: Math.atan2(b[1] - a[1], b[0] - a[0]), z: c[0], y: c[1] }
})()
const los = (j: number, n: number) => (((Math.sin(j * 12.9898 + n * 78.233) * 43758.5453) % 1) + 1) % 1
/** oderwana etykieta nr j opada przed drukarkę i kładzie się płasko na podłodze; u = sekundy od oderwania */
const kartka = (d: Drukarka, j: number, u: number, druk: 'void' | 'druk') => {
  if (u < 0) return
  const w = wlasne(d)
  const q = w.kartki[j % w.kartki.length]
  q.g.visible = true
  q.m.map = druk === 'void' ? w.teks.void : w.teks.druk
  const T = 0.56
  const f = clamp01(u / T)
  const zL = WIS.z + 7 + 4 * los(j, 1)
  const yL = 0.03 + 0.006 * (j % w.kartki.length)
  const xL = XE + (los(j, 2) - 0.5) * 3
  const kat = lerp(WIS.kat, 0, IO(f)) - 0.75 * Math.sin(Math.PI * f)
  q.g.position.set(lerp(XE, xL, f), lerp(WIS.y, yL, f * f), lerp(WIS.z, zL, 1 - (1 - f) * (1 - f)))
  q.g.rotation.set(-Math.PI / 2 - kat, (los(j, 3) - 0.5) * 0.6 * IO(f), 0)
}

// ───────────────────────── pasmo prześwietlenia ─────────────────────────

const RTG = '#123A50'
const SZ = 430
const SKOS = 110
const W_ = 1920
const HH = 1080
/** ta sama poza widziana w paśmie: płaski ciemny kadr, drukarka jak szkic, etykiety przygaszone, chipy na wierzchu */
const rtg = (p: Poza, chipy?: (d: Drukarka, t: number) => void, tlo = RTG): Poza => (d, t) => {
  const r = p(d, t)
  const w = wlasne(d)
  w.glina(1, '#5F8296')
  d.ekMat.color.setScalar(0.55)
  d.tasma.barwa(0.5)
  d.wydruk.barwa(0.5)
  for (const q of w.kartki) if (q.g.visible) q.chip.visible = true
  chipy?.(d, t)
  return { kadr: r.kadr, ust: { ...r.ust, tlo, cien: 0.2, kluczSila: 1.5 } }
}
const pasmo = (x: number, sz = SZ) => `M${(x + SKOS).toFixed(1)} 0H${(x + sz + SKOS).toFixed(1)}L${(x + sz - SKOS).toFixed(1)} 1080H${(x - SKOS).toFixed(1)}Z`
const Brzegi: React.FC<{ x: number; sz?: number }> = ({ x, sz = SZ }) => (
  <svg width={W_} height={HH} style={{ position: 'absolute', left: 0, top: 0 }}>
    {[x, x + sz].map((v, i) => <path key={i} d={`M${v + SKOS} -10L${v - SKOS} 1090`} stroke="#FFFFFF" strokeWidth={8} />)}
  </svg>
)
/** pasmo stojące w obrazie: x(t) = lewy brzeg w px */
const skan = (B: Budowa, od: number, doo: number, x: (t: number) => number, poza: Poza, sz: (t: number) => number = () => SZ) => {
  B.ujecie({ od, doo, poza, sc: (t) => pasmo(x(t), sz(t)) })
  B.N.push({ od, doo, el: (t) => <Brzegi x={x(t)} sz={sz(t)} /> })
}
/** Przejście: pasmo przejeżdża przez cały kadr, za nim jest już nowa scena. Wywołać po dodaniu nowej sceny. wPrawo = kierunek jazdy. */
const przeswietl = (B: Budowa, t: number, stara: Poza, o: { wPrawo?: boolean; dl?: number; chipy?: (d: Drukarka, t: number) => void; stareRtg?: Poza; g?: number } = {}) => {
  const { wPrawo = true, dl = 0.56, chipy, stareRtg, g = 0.6 } = o
  const A = -SZ - SKOS - 10
  const Z = W_ + SKOS + 10
  const x = (tt: number) => (wPrawo ? lerp(A, Z, k(tt, t, t + dl, Easing.bezier(0.45, 0.05, 0.6, 1))) : lerp(Z, A, k(tt, t, t + dl, Easing.bezier(0.45, 0.05, 0.6, 1))))
  B.ujecie({ od: t, doo: t + dl, poza: stara, sc: (tt) => { const v = x(tt) + SZ / 2; return wPrawo ? `M${v + SKOS} 0H2100V1080H${v - SKOS}Z` : `M-200 0H${v + SKOS}L${v - SKOS} 1080H-200Z` } })
  skan(B, t, t + dl, x, stareRtg ?? rtg(stara, chipy))
  B.dz('wysun', t + 0.12, g)
  B.dz('prad', t + 0.1, 0.18)
}

// ───────────────────────── film ─────────────────────────

const RF: [string, 0 | 1, string?][] = [['RFID Status', 1], ['RFID Test', 1], ['RFID Calibrate', 1], ['Read Power', 1], ['Write Power', 1], ['RFID Antenna', 1], ['RFID Valid Count', 1], ['RFID Void Count', 1]]
const LISTA_RFID: StanEkranu = { e: 'lista', karta: 3, nag: 'RFID', poz: RF }
const DOM: StanEkranu = { e: 'home', stan: 'idle' }
/** przycisk na dole ekranów RFID Calibrate i RFID Test (ekrany ZT231 rozciągnięte do 847 px) */
const R_START = R_EK(((696 + 40) * 847) / 800)

const rfid = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { GUZ, EKR, W } = H
  const F = H.z421 ? 1.12 : 1

  // ═════ 1. Każda etykieta z nadrukiem VOID ═════
  const woj = T(1, 'void')
  const CZ = woj - 0.2
  const s2 = S(2)
  const c2 = s2 - 0.1
  /** chwile oderwania: co pół sekundy wychodzi następna etykieta */
  const OD1 = Array.from({ length: 12 }, (_, i) => 0.62 + i * 0.5)
  const KON1 = c2 - 0.3 // od tej chwili ostatnia etykieta zostaje w drukarce
  const C1 = OD1.filter((c) => c < KON1)
  const n1 = (t: number) => C1.reduce((s, c) => s + k(t, c, c + 0.34, IO), 0)
  const WYS = SKOK - 0.1
  const druk1 = (d: Drukarka, t: number) => {
    wlasne(d)
    const byly = C1.filter((c) => c <= t).length
    const w = t < C1[0] ? WYS * k(t, -0.3, 0.3, OUT) : WYS - SKOK * (byly - n1(t))
    const p = 3 * SKOK + (t < C1[0] ? w - WYS : SKOK * n1(t)) + WYS
    d.etykiety({ posuw: p + 0.05, wystaje: w, druk: VOID, szer: SZE })
    C1.forEach((c, j) => kartka(d, j, t - c, 'void'))
  }
  const k1: Kl[] = [
    { t: 0, az: 22, el: 33, d: 30, cel: [XE, 15.6, 23], fov: 28 },
    { t: CZ - 0.1, az: 6, el: 27, d: 36, cel: [XE, 15.4, 23], fov: 28 },
    { t: CZ + 0.22, az: -11, el: 5, d: 112 * F, cel: [W / 2, 23.4, 0], fov: 28 },
    { t: s2 - 0.34, az: -5, el: 5, d: 109 * F, cel: [W / 2, 23.4, 0], fov: 28 },
    { t: s2 + 0.5, az: 4, el: 22, d: 72 * F, cel: [3 + W / 2, 18, 10], fov: 28 },
  ]
  const s1w = haslo({ tx: 'VOID', ref: lot(CZ + 0.5, k1, { dryf: 0 }), szer: 0.7 })
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k1)
    druk1(d, t)
    s1w(d, c, oknoSlowa(t, CZ + 0.23, s2 - 0.32), '#FFFFFF', { dy: -0.9 * (1 - k(t, CZ + 0.23, CZ + 0.5, OUT)) })
    return c
  }
  const p1c: Poza = (d, t) => { const c = p1(d, t); return { kadr: c, ust: czerwono(cien(c)) } }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: CZ, krag: { p: punkt(2.6), dl: 0.25 }, poza: p1c })
  B.dz('szum', 0.1, 0.35)
  C1.forEach((c) => { B.dz('druk', c, 0.3, { dl: 0.3 }); B.dz('oderwij', c + 0.02, c > CZ ? 0.2 : 0.35) })
  B.dz('uderzenie', CZ + 0.24, 0.35)

  // ═════ 2. Pasmo staje na etykiecie: chip bez zapisu ═════
  const nie2 = T(2, 'nie')
  const chi = T(2, 'chipa')
  const ozn = T(2, 'oznacza')
  const nud = T(2, 'nieudaną')
  const s3 = S(3)
  const c3 = s3 - 0.1
  const L2 = punkt(srodek(P2, 0))
  const k2: Kl[] = [
    { t: c2, az: -20, el: 36, d: 36, cel: [L2[0] - 0.3, L2[1] + 0.2, L2[2] - 0.6], fov: 28 },
    { t: nie2, az: -7, el: 47, d: 26, cel: L2, fov: 28 },
    { t: ozn, az: 4, el: 50, d: 23.5, cel: L2, fov: 28 },
    { t: c3 + 0.5, az: 12, el: 46, d: 25, cel: L2, fov: 28 },
  ]
  const p2: Poza = (d, t) => {
    etVoid(d)
    const c = lot(t, k2)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  const chip2 = (d: Drukarka) => chipNaTorze(d, 0, srodek(P2, 0))
  const Xch = (t: number) => naEkran(lot(t, k2), L2)[0]
  // pasmo wjeżdża z lewej, staje na chipie, potem się cofa
  const SZ2 = (t: number) => lerp(SZ, 900, k(t, nie2 - 0.1, chi, IO))
  const X2 = (t: number) => lerp(-SZ - SKOS - 20, Xch(t) - SZ2(t) / 2, k(t, s2 + 0.5, nie2, IO)) - (Xch(t) + 900) * k(t, ozn + 0.1, nud - 0.1, IN)
  const p2x = rtg(p2, chip2)
  B.ujecie({ od: c2, poza: p2 })
  przeswietl(B, c2, p1c, { chipy: (d) => chipNaTorze(d, 0, 2.6) })
  skan(B, s2 + 0.5, nud, X2, p2x, SZ2)
  B.podpis('chip RFID', L2, nie2 + 0.02, ozn - 0.06, 250, 250)
  B.napis('chip bez zapisu', chi - 0.1, ozn + 0.24)
  // przekreślenie etykiety: drukarka oznacza ją jako nieudaną
  B.N.push({
    od: nud - 0.1,
    doo: c3 + 0.02,
    el: (t, c) => {
      const s0 = srodek(P2, 0)
      const q = (x: number, s: number) => naEkran(c, punkt(s, x))
      const [a1, a2, b1, b2] = [q(ET_X + 0.7, s0 + 2.1), q(ET_X + SZE - 0.7, s0 - 2.1), q(ET_X + SZE - 0.7, s0 + 2.1), q(ET_X + 0.7, s0 - 2.1)]
      const li = (a: [number, number], b: [number, number], u: number) => `M${a[0]} ${a[1]}L${lerp(a[0], b[0], u)} ${lerp(a[1], b[1], u)}`
      const ile = 1 - k(t, c3 - 0.2, c3 - 0.02, IN) // kreski cofają się, zanim wejdzie następna scena
      return ile < 0.01 ? null : (
        <svg width={W_} height={HH} style={{ position: 'absolute', left: 0, top: 0 }}>
          <path d={li(a1, a2, ile * k(t, nud - 0.06, nud + 0.1, OUT))} stroke={CZERW} strokeWidth={26} strokeLinecap="round" />
          {t > nud + 0.06 && <path d={li(b1, b2, ile * k(t, nud + 0.06, nud + 0.22, OUT))} stroke={CZERW} strokeWidth={26} strokeLinecap="round" />}
        </svg>
      )
    },
  })
  B.dz('klik', nie2, 0.7)
  B.dz('uderzenie', nud + 0.02, 0.6)
  B.dz('uderzenie', nud + 0.16, 0.6)

  // ═════ 3. Trzy etykiety: w jednej nie ma chipa; RFID Gen 2 ═════
  const mus = T(3, 'musi')
  const chi3 = T(3, 'chip')
  const std = T(3, 'standardzie')
  const gen = T(3, 'drugiej')
  const s4 = S(4)
  const c4 = s4 - 0.1
  const Y3 = 60
  const XL = [-11.2, 0, 11.2]
  const k3: Kl[] = [
    { t: c3, az: -16, el: 9, d: 48, cel: [0, Y3 - 0.6, 0], fov: 28 },
    { t: chi3, az: -3, el: 6, d: 44, cel: [0, Y3 - 0.8, 0], fov: 28 },
    { t: c4 + 0.4, az: 9, el: 5, d: 42.5, cel: [0.3, Y3 - 0.8, 0], fov: 28 },
  ]
  const ZAM = std + 0.1 // etykieta bez chipa odwraca się i wraca z chipem
  const ob3 = (t: number) => Math.PI * 2 * k(t, ZAM - 0.1, ZAM + 0.5, IO)
  const p3: Poza = (d, t) => {
    tylkoPustka(d)
    const w = wlasne(d)
    w.luzne.forEach((m, i) => {
      m.visible = true
      const we = k(t, c3 - 0.1 + i * 0.07, c3 + 0.5 + i * 0.07, OUT)
      m.position.set(XL[i], Y3 + lerp(-16, 0, we), 0)
      m.rotation.set(0, i === 2 ? ob3(t) : 0, 0)
    })
    return { kadr: lot(t, k3), ust: jasno({ podloga: false, klucz: [-14, 30 + Y3, 44], cienCel: [0, Y3, 0], cienR: 26 }) }
  }
  const chipyLuzne = (d: Drukarka, t: number, bez = -1) =>
    wlasne(d).luzne.forEach((m, i) => {
      ;(m.material as THREE.MeshStandardMaterial).color.setScalar(0.5)
      if (i === bez && ob3(t) < 1.5 * Math.PI) return // chip dochodzi, gdy etykieta stoi bokiem do kamery
      chip(d, i, [m.position.x, m.position.y, 0.06], [0, m.rotation.y, 0])
    })
  const p3x = rtg(p3, (d, t) => chipyLuzne(d, t, 2))
  const X3 = (t: number) => {
    const na = (i: number, u: number) => naEkran(lot(u, k3), [XL[i], Y3, 0])[0] - SZ / 2
    const A = -SZ - SKOS - 20
    const j = k(t, mus - 0.35, mus + 0.05, IO)
    const l = k(t, mus + 0.12, chi3 + 0.25, IO)
    const m = k(t, gen + 0.3, gen + 0.9, IN)
    return lerp(lerp(lerp(A, na(0, t), j), na(2, t), l), W_ + SKOS + 20, m)
  }
  const SZ3 = (t: number) => lerp(SZ, 520, k(t, mus, chi3))
  B.ujecie({ od: c3, poza: p3 })
  przeswietl(B, c3, p2, { wPrawo: false, chipy: chip2 })
  skan(B, mus - 0.35, c4, X3, p3x, SZ3)
  const znak = (i: number, od: number, doo: number, ok: boolean) =>
    B.N.push({
      od,
      doo,
      el: (t, c) => {
        const [x, y] = naEkran(c, [XL[i], Y3 - 5.1, 0])
        const s = k(t, od, od + 0.2, Easing.bezier(0.2, 1.6, 0.4, 1)) * (1 - k(t, doo - 0.1, doo))
        return (
          <svg width={150} height={150} viewBox="-75 -75 150 150" style={{ position: 'absolute', left: x - 75, top: y - 75, transform: `scale(${s})` }}>
            <circle r={62} fill={ok ? ZIEL : CZERW} />
            <path d={ok ? 'M-28 2L-8 22L30 -20' : 'M-23 -23L23 23M23 -23L-23 23'} fill="none" stroke="#FFFFFF" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      },
    })
  const KZ = c4 - 0.06
  znak(0, mus + 0.1, KZ, true)
  znak(1, mus + 0.36, KZ, true)
  znak(2, chi3 + 0.3, ZAM, false)
  znak(2, ZAM + 0.42, KZ, true)
  B.napis('chip w każdej etykiecie', T(3, 'każdej') - 0.04, std - 0.1)
  B.napis('RFID Gen 2', gen - 0.06, c4 - 0.04)
  for (const x of [0, 0.08, 0.16]) B.dz('wysun', c3 + 0.2 + x, 0.35)
  B.dz('klik', mus + 0.12, 0.7)
  B.dz('klik', mus + 0.38, 0.7)
  B.dz('uderzenie', chi3 + 0.32, 0.6)
  B.dz('nasun', ZAM + 0.2, 0.5)
  B.dz('klik', ZAM + 0.44, 0.8)

  // ═════ 4. Kalibracja etykiet: lot przez menu ═════
  const men = T(4, 'menu')
  const pri = T(4, 'druk')
  const sen = T(4, 'czujniki')
  const man = T(4, 'ręczna')
  const kal = T(4, 'kalibracja', 2)
  const s5 = S(5)
  const c5 = s5 - 0.1
  lotMenu(B, [
    { od: c4, e: DOM, tr: men + 0.04, traf: true, r: R_EK(790) },
    { od: men + 0.3, e: { e: 'druk' }, tr: sen, traf: 2, r: R_EK(158 + 2 * 78 + 38) },
    { od: sen + 0.26, e: { e: 'druk', sensory: 1 }, tr: man + 0.04, traf: 3, r: R_EK(158 + 3 * 78 + 38) },
  ], c5 + 0.5, { talia: { od: kal + 0.02, kon: c5 - 0.12 } })
  const p4 = B.U[B.U.length - 1].poza
  przeswietl(B, c4, p3, { chipy: (d, t) => chipyLuzne(d, t) })
  B.sciezka([['Menu', men - 0.04], ['Print', pri - 0.04], ['Sensors', sen - 0.04], ['Manual Calibration', man - 0.04]], c5 - 0.02)
  B.napis('kalibracja etykiet', T(4, 'kalibracja') - 0.04, men - 0.14, { y: 22 })
  B.dz('szum', c4 + 0.2, 0.3)

  // ═════ 5. FEED: jedna etykieta wystaje ═════
  const fid = T(5, 'wysuwu')
  const nac = T(5, 'naciśnij')
  const wys5 = T(5, 'wysunie')
  const jed = T(5, 'jedna')
  const odr = T(5, 'nie')
  const s6 = S(6)
  const c6 = s6 - 0.1
  const G = GUZ(1)
  const k5: Kl[] = [
    { t: c5, az: -24, el: 8, d: 88 * F, cel: [-1 + W / 2, 15, 8], fov: 28 },
    { t: nac, az: -10, el: 7, d: 27, cel: [G[0] + 2.4, G[1] + 0.6, G[2]], fov: 28 },
    { t: fid + 0.15, az: -4, el: 8, d: 24, cel: [G[0] + 2.6, G[1] + 0.4, G[2]], fov: 28 },
    { t: jed + 0.1, az: 22, el: 25, d: 38, cel: [XE - 1, 16.2, 22.4], fov: 28 },
    { t: odr + 0.2, az: 31, el: 27, d: 31, cel: [XE, 16, 22.8], fov: 28 },
    { t: c6 + 0.5, az: 38, el: 25, d: 30, cel: [XE, 16, 22.8], fov: 28 },
  ]
  const w5 = (t: number) => -1.2 + (SKOK + 1.15) * k(t, fid + 0.08, wys5 + 0.5, IO)
  const p5 = (d: Drukarka, t: number): Kadr => {
    const w = w5(t)
    d.etykiety({ posuw: 3 * SKOK + w + 0.05, wystaje: w, druk: 'puste', szer: SZE })
    d.wcisnij(1, wcis(t, fid))
    return lot(t, k5)
  }
  const p5z: Poza = (d, t) => { const c = p5(d, t); return { kadr: c, ust: zalane(ZOLTE, cien(c)) } }
  B.ujecie({ od: c5, poza: (d, t) => { const c = p5(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: odr - 0.2, krag: { p: punkt(2.6), dl: 0.36 }, poza: p5z })
  przeswietl(B, c5, p4, { wPrawo: false })
  B.napis('kalibracja RFID', T(5, 'kalibracja') - 0.04, nac - 0.1)
  B.podpis('FEED', [G[0], G[1], G[2]], nac + 0.02, wys5 - 0.2, 340, -90)
  B.napis('jedna etykieta', jed - 0.04, odr - 0.1)
  B.napis('nie odrywaj jej', odr - 0.02, c6 - 0.06)
  B.dz('guziki', fid, 1)
  B.dz('druk', fid + 0.1, 0.35, { dl: wys5 + 0.35 - fid })
  B.dz('klik', odr, 0.6)

  // ═════ 6a. Menu RFID › RFID Calibrate ═════
  const men6 = T(6, 'menu')
  const wyb = T(6, 'wybierz')
  const kal6 = T(6, 'kalibrację')
  const dru = T(6, 'drukarka')
  const c6b = dru - 0.2
  lotMenu(B, [
    { od: c6, e: DOM, tr: men6 + 0.04, traf: true, r: R_EK(790) },
    { od: men6 + 0.3, e: LISTA_RFID, tr: wyb + 0.1, traf: 2, r: R_LISTA(2) },
    { od: wyb + 0.36, e: { e: 'rfidkal', stan: 'start' }, tr: kal6 + 0.3, traf: true, r: R_START },
  ], c6b + 0.6)
  const p6m = B.U[B.U.length - 1].poza
  przeswietl(B, c6, p5z, { chipy: (d, t) => { for (let i = 0; i < 3; i++) chipNaTorze(d, i, srodek(3 * SKOK + w5(t) + 0.05, i)) } })
  B.sciezka([['Menu', men6 - 0.04], ['RFID', T(6, 'er') - 0.02], ['RFID Calibrate', wyb - 0.06]], c6b - 0.02)

  // ═════ 6b. Cały kadr prześwietlony: etykieta szuka miejsca nad anteną ═════
  const mie = T(6, 'miejsce')
  const nad = T(6, 'nad')
  const ant = T(6, 'anteną')
  const s7 = S(7)
  const c7 = s7 - 0.1
  /** miejsce toru nad środkiem anteny */
  const SA = (() => { let s = 0; while (tor(s)[0] > ANT_SR[2]) s -= 0.01; return s })()
  const S6 = (t: number) => {
    const q: [number, number][] = [[c6b + 0.3, 2.6], [c6b + 0.95, SA - 3.4], [mie + 0.25, SA + 2.1], [mie + 0.6, SA - 1.3], [nad - 0.02, SA]]
    for (let i = 0; i < q.length - 1; i++) if (t < q[i + 1][0]) return lerp(q[i][1], q[i + 1][1], k(t, q[i][0], q[i + 1][0], IO))
    return SA
  }
  const ZI6 = nad
  const k6: Kl[] = [
    { t: c6b, az: 42, el: 30, d: 46, cel: [XE, 15.8, 16.5], fov: 28 },
    { t: mie, az: 30, el: 42, d: 35, cel: [XE, 15.8, 16], fov: 28 },
    { t: ant, az: 18, el: 58, d: 30, cel: [XE, ANT_SR[1] + 0.3, ANT_SR[2]], fov: 28 },
    { t: c7 + 0.5, az: 12, el: 60, d: 29, cel: [XE, ANT_SR[1] + 0.3, ANT_SR[2]], fov: 28 },
  ]
  const p6 = (d: Drukarka, t: number): Kadr => {
    odlec(d, 1)
    d.czesci.sciana.visible = true
    for (const g of [d.glowica, d.belka, d.kalka, d.trzpienie, d.rolka, d.wieszak, d.napinacz]) g.visible = false
    const s = S6(t)
    d.etykiety({ posuw: s + 0.5 * SKOK + 3 * SKOK, wystaje: s + SKOK / 2 + 0.1, druk: 'puste', od: -13, szer: SZE })
    d.rolka.visible = d.wieszak.visible = false
    return lot(t, k6)
  }
  const chip6 = (kol: string) => (d: Drukarka, t: number) => {
    wlasne(d).antena.visible = true
    const s = S6(t)
    chipNaTorze(d, 0, s)
    chipNaTorze(d, 1, s - SKOK, 1, 0.35)
    const [z, y] = tor(SA)
    const bl = clamp01(1.25 - Math.abs(s - SA) / 4.2)
    falowanie(d, [XE, y + 0.25, z], [-Math.PI / 2 - Math.atan(RYN.m), 0, 0], t, 5.2, kol, 0.35 + 0.65 * bl, 4)
  }
  const p6x = rtg((d, t) => { const c = p6(d, t); return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) } }, chip6('#7FD1F2'))
  const p6z = rtg((d, t) => { const c = p6(d, t); return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) } }, chip6('#FFFFFF'), ZIEL)
  B.ujecie({ od: c6b, poza: p6x })
  B.ujecie({ od: ZI6, krag: { p: punkt(SA), dl: 0.34 }, poza: p6z })
  przeswietl(B, c6b, p6m, { wPrawo: false, stareRtg: p6x })
  B.podpis('chip', (t) => punkt(S6(t)), T(6, 'znajdzie') - 0.02, mie + 0.2, 300, -200)
  B.podpis('antena', [ANT.x0 + 1.2, naPlytce(ANT.z0 + 0.6, 0.16), ANT.z0 + 0.6], mie + 0.3, ZI6 - 0.02, -260, 220)
  B.napis('chip nad anteną', ZI6 + 0.06, c7 - 0.04)
  B.dz('druk', c6b + 0.3, 0.3, { dl: nad - c6b - 0.3 })
  B.dz('klik', ZI6, 1)
  B.dz('lampka', ZI6 + 0.04, 0.8)

  // ═════ 7. RFID Test: odczyt i zapis, GOTOWE ═════
  const tst = T(7, 'teście')
  const tes = T(7, 'er') + 0.4
  const odc = T(7, 'okej', 1)
  const zap = T(7, 'okej', 2)
  const got = T(7, 'gotowe')
  const s8 = S(8)
  const ZI = got - 0.22
  const c8 = s8 - 0.06
  lotMenu(B, [
    { od: c7, e: LISTA_RFID, tr: tst + 0.06, traf: 1, r: R_LISTA(1) },
    { od: tst + 0.4, e: (t) => ({ e: 'rfidtest', odczyt: t > odc, zapis: t > zap }), tr: tes + 0.02, traf: true, r: R_START },
  ], ZI + 0.5)
  przeswietl(B, c7, p6z, { stareRtg: p6x })
  B.sciezka([['RFID', c7 + 0.2], ['RFID Test', tst - 0.02]], ZI - 0.04)
  B.dz('klik', odc, 1)
  B.dz('klik', zap, 1)
  const k7: Kl[] = [
    { t: ZI, az: 10, el: 5, d: 112 * F, cel: [W / 2, 23.4, 0], fov: 28 },
    { t: c8 + 0.5, az: 3, el: 5, d: 105 * F, cel: [W / 2, 23.4, 0], fov: 28 },
  ]
  const s7w = haslo({ tx: 'GOTOWE', ref: lot(ZI + 0.5, k7, { dryf: 0 }), szer: 0.74 })
  const OD7 = [ZI + 0.2, ZI + 0.66, ZI + 1.12]
  const p7 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k7)
    const byly = OD7.filter((x) => x <= t).length
    const w = WYS - SKOK * (byly - OD7.reduce((s, x) => s + k(t, x, x + 0.32, IO), 0))
    d.etykiety({ posuw: 3 * SKOK + w + 0.05, wystaje: w, druk: 'druk', szer: SZE })
    OD7.forEach((x, i) => kartka(d, i, t - x, 'druk'))
    s7w(d, c, oknoSlowa(t, ZI + 0.24, c8 - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZI + 0.24, ZI + 0.5, OUT)) })
    return c
  }
  const p7z: Poza = (d, t) => { const c = p7(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } }
  B.ujecie({ od: ZI, krag: { p: [0, 59.4, 0], dl: 0.25 }, poza: p7z })
  B.dz('uderzenie', ZI + 0.25, 0.95)
  OD7.forEach((x) => B.dz('oderwij', x, 0.25))

  // ═════ 8. Pokrywa zamknięta, inne czytniki dalej ═════
  const zam = T(8, 'zamknij')
  const pok = T(8, 'pokrywę')
  const ods = T(8, 'odsuń')
  const inn = T(8, 'inne')
  const s9 = S(9)
  const c9 = s9 - 0.1
  const k8: Kl[] = [
    { t: c8, az: 40, el: 14, d: 112 * F, cel: [3 + W / 2, 21, 0], fov: 28 },
    { t: pok + 0.3, az: 32, el: 14, d: 112 * F, cel: [2 + W / 2, 18, 0], fov: 28 },
    { t: inn, az: 12, el: 19, d: 144 * F, cel: [W / 2, 13, 0], fov: 28 },
    { t: c9 + 0.5, az: 4, el: 20, d: 152 * F, cel: [W / 2, 13, 0], fov: 28 },
  ]
  const ZP = pok + 0.36
  const p8: Poza = (d, t) => {
    d.otworz(1 - k(t, zam - 0.02, ZP, Easing.bezier(0.5, 0, 0.85, 0.75)))
    etVoid(d)
    const c = lot(t, k8)
    return { kadr: c, ust: jasno({ ...cien(c), cienR: 46 }) }
  }
  const chip8 = (d: Drukarka) => chipNaTorze(d, 0, srodek(P2, 0))
  B.ujecie({ od: c8, poza: p8 })
  przeswietl(B, c8, p7z, { wPrawo: false, chipy: (d) => chipNaTorze(d, 0, 2.6) })
  B.napis('zamknij pokrywę', zam - 0.02, ods - 0.1)
  B.napis('inne czytniki RFID dalej', inn - 0.04, c9 - 0.04)
  B.dz('pokrywa', ZP - 0.06, 1)
  // obce czytniki: schemat 2D, fale najpierw sięgają drukarki, potem odjeżdżają razem ze źródłem
  const BOK = 13.7 + W / 2 // pół szerokości drukarki
  B.N.push({
    od: ods - 0.2,
    doo: c9,
    el: (t, c) => {
      const we = k(t, ods - 0.2, ods + 0.1, OUT)
      const wyj = 420 * k(t, c9 - 0.4, c9 - 0.02, IN) // przed następną sceną czytniki zjeżdżają za brzegi kadru
      const u = k(t, inn - 0.1, T(8, 'czytniki') + 0.45, IO)
      const kol = new THREE.Color(CZERW).lerp(new THREE.Color('#5B6873'), k(u, 0.55, 0.9)).getStyle()
      const [, gr] = naEkran(c, [W / 2, 0.1, 6])
      // obrys drukarki w kadrze: czytniki stoją tuż obok niej, a ich fale sięgają jej boków
      const xs: number[] = []
      for (const x of [W / 2 - BOK, W / 2 + BOK]) for (const y of [0, 32.4]) for (const z of [-24, 25]) xs.push(naEkran(c, [x, y, z])[0])
      const brzeg = { [-1]: Math.min(...xs), [1]: Math.max(...xs) } as Record<number, number>
      return (
        <svg width={W_} height={HH} style={{ position: 'absolute', left: 0, top: 0 }}>
          {[-1, 1].map((s) => {
            const x0 = brzeg[s] + s * 190
            const x = lerp(x0, s < 0 ? Math.min(180, x0) : Math.max(W_ - 180, x0), u) + s * wyj
            const y = gr - 190
            const R = lerp(230, 170, u)
            return (
              <g key={s} transform={`translate(${x} ${y}) scale(${we}) translate(${-x} ${-y})`}>
                {[0, 1, 2].map((i) => {
                  const f = ((t * 1.1 + i / 3) % 1 + 1) % 1
                  const r = 84 + (R - 84) * f
                  const a = 0.72
                  const [cx, cy] = [Math.cos(a) * r, Math.sin(a) * r]
                  return <path key={i} d={`M${x - s * cx} ${y - cy}A${r} ${r} 0 0 ${s < 0 ? 1 : 0} ${x - s * cx} ${y + cy}`} fill="none" stroke={kol} strokeWidth={9} strokeLinecap="round" opacity={Math.sin(Math.PI * f)} />
                })}
                <circle cx={x} cy={y} r={74} fill="#13202B" />
                <g transform={`translate(${x} ${y}) scale(${-s * 1.36} 1.36)`} fill="none" stroke="#FFFFFF" strokeWidth={8} strokeLinecap="round">
                  <circle cx={-20} r={6} fill="#FFFFFF" stroke="none" />
                  <path d="M-6 -15A21 21 0 0 1 -6 15M8 -26A37 37 0 0 1 8 26" />
                </g>
              </g>
            )
          })}
        </svg>
      )
    },
  })
  B.dz('wysun', inn + 0.1, 0.7)
  B.dz('szum', ods, 0.3)

  // ═════ 9a. Nie pomogło: pasmo staje na module RFID ═════
  const mod = T(9, 'moduł')
  const nap = T(9, 'naprawy')
  const zgl = T(9, 'zgłoś')
  const KON = zgl - 0.12
  const k9: Kl[] = [
    { t: c9, az: 30, el: 17, d: 84 * F, cel: [3 + W / 2, 16, 6], fov: 28 },
    { t: mod + 0.1, az: 24, el: 26, d: 48, cel: [XE, 15.4, 15], fov: 28 },
    { t: zgl + 0.6, az: 14, el: 30, d: 44, cel: [XE, 15.2, 15.5], fov: 28 },
  ]
  const p9: Poza = (d, t) => {
    etVoid(d)
    const c = lot(t, k9)
    return { kadr: c, ust: czerwono(cien(c)) }
  }
  // w paśmie nie ma obudowy ani głowicy: widać samą antenę pod etykietami
  const p9x = rtg((d, t) => {
    const r = p9(d, t)
    d.obudowa(false)
    d.czesci.sciana.visible = true
    for (const g of [d.glowica, d.belka, d.kalka, d.trzpienie]) g.visible = false
    return r
  }, (d, t) => {
    wlasne(d).antena.visible = true
    for (let i = 0; i < 2; i++) chipNaTorze(d, i, srodek(P2, i), 1, i ? 0.35 : 1)
    const u = k(t, nap - 0.2, nap + 0.2)
    const [z, y] = tor(SA)
    falowanie(d, [XE, y + 0.25, z], [-Math.PI / 2 - Math.atan(RYN.m), 0, 0], t, 3.4, '#FF6A5E', 0.9 * (1 - u), 4)
  })
  const Xan = (t: number) => naEkran(lot(t, k9), ANT_SR)[0]
  const SZ9 = (t: number) => lerp(SZ, 820, k(t, mod - 0.1, mod + 0.5, IO))
  // pasmo wchodzi z prawej, a przed zgłoszeniem zjeżdża z kadru w lewo
  const X9 = (t: number) => lerp(lerp(W_ + SKOS + 20, Xan(t) - SZ9(t) / 2, k(t, T(9, 'pomogło'), mod + 0.2, IO)), -SZ9(t) - SKOS - 30, k(t, KON - 0.42, KON - 0.02, IN))
  B.ujecie({ od: c9, poza: p9 })
  przeswietl(B, c9, p8, { chipy: chip8 })
  skan(B, T(9, 'pomogło'), KON, X9, p9x, SZ9)
  B.podpis('moduł RFID', [ANT.x0 + 1.2, naPlytce(ANT.z0 + 0.6, 0.16), ANT.z0 + 0.6], mod + 0.16, KON - 0.5, -330, 240)
  B.dz('klik', mod + 0.2, 0.7)
  B.dz('uderzenie', nap, 0.4)

  // ═════ 9b. Zgłoszenie ═════
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: EKR })
  const kon = B.U[B.U.length - 1]
  kon.krag = undefined
  kon.od = KON
  przeswietl(B, KON, p9, { wPrawo: false, stareRtg: p9x })
  B.dz('wysun', KON - 0.34, 0.4)
  return q
}

export const Zt411RfidVoid = utworzFilm('ZT411', rfid)
export const Zt421RfidVoid = utworzFilm('ZT421', rfid)
