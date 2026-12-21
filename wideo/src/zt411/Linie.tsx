import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { wysun } from '../zt231/Docisk'
import { CZERW, IOQ, ciemno, czerwono, jasno, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { ET_X, GL_OS, SCIANA, SKOK, X_DR, tor, type Drukarka, type Wstega } from './model'
import { NAW_KAT, ZIEL, ZOLTE, cien, czyscGlowice, czyscWalek, haslo, odl, oknoSlowa, otwarta, panel, przesunTasme, samaGlowica, scenaKoncowa, startPrzyciskiem, utworzFilm, wBok, zalane, type Budowa, type Koniec } from './Zestaw'

// Białe linie na etykietach ZT411 i ZT421 (port filmu ZT231): punkt głowicy, który nie grzeje.
// Motyw: jedna biała pionowa linia stoi w tym samym miejscu kadru, a świat za nią się zmienia. Nowe sceny otwierają się z tej linii.
// Ściera ją dopiero patyczek; w ostatniej scenie wraca dokładnie w to samo miejsce.
// ZT421: głowica i etykiety szersze (podkład 10,6 cm), linia stoi dalej w prawo (XL), kadry ogólne odsunięte o F.

/** gdzie stoi linia w kadrze (px) */
const X = 1100
const GR = 12
const STALOWE = '#93A6B3'
const CIEMNE = '#1A2127'
/** gdzie stoi linia w poprzek drukarki (cm) */
const xLinii = (W: number) => (W ? 4.4 : 2.4)
/** pół szerokości białej linii na wydruku (cm) */
const POL = 0.06
/**
 * Rząd punktów grzejnych: pod brązowym paskiem (najniższy brzeg paska: z = 19,3, y = 16,9 przy zamkniętej głowicy),
 * w układzie głowicy (oś obrotu GL_OS). Głowica podniesiona tak jak po otwarciu (NAW_KAT), bo patyczek czyści ją w tym położeniu.
 */
const KAT = -NAW_KAT
const PY = 16.885 - GL_OS[1]
const PZ = 19.3 - GL_OS[0]
const RZAD: [number, number] = [GL_OS[1] + PY * Math.cos(KAT) - PZ * Math.sin(KAT), GL_OS[0] + PY * Math.sin(KAT) + PZ * Math.cos(KAT)]
/** pierwszy punkt rzędu (cm) i odstęp (schemat: co 1 mm, w głowicy są gęściej) */
const X0P = -2.0
const KROK = 0.1

/**
 * Kamera w płaszczyźnie linii: wszystko, co leży na x = XL, rzutuje się na pionową prostą w kolumnie X,
 * niezależnie od tego, jak etykieta się wygina i jak blisko jest kamera.
 */
const naLinii = (XL: number, c: Kadr): Kadr => {
  const u = (X - 960) / (540 / Math.tan(((c.fov ?? 28) * Math.PI) / 360))
  const fx = -u / Math.hypot(1, u)
  const q = Math.sqrt(1 - fx * fx)
  const [dy, dz] = [c.cel[1] - c.poz[1], c.cel[2] - c.poz[2]]
  const h = Math.hypot(dy, dz)
  const D = odl(c)
  const f: V3 = [fx, (q * dy) / h, (q * dz) / h]
  const poz: V3 = [XL, c.poz[1], c.poz[2]]
  return { ...c, poz, cel: [poz[0] + f[0] * D, poz[1] + f[1] * D, poz[2] + f[2] * D], gora: [0, -f[2], f[1]] }
}

/** parametr `gora` hasła tak dobrany, żeby dół liter wypadł w wierszu y (px) kadru c; potrzebne, gdy w kadrze jest sama głowica */
const nadLinia = (c: Kadr, gl: number, y: number, W: number) => {
  const a = Math.atan2(c.poz[0] - c.cel[0], c.poz[2] - c.cel[2])
  const f = [-Math.sin(a), -Math.cos(a)]
  const g0 = (x: number, z: number) => (x - c.poz[0]) * f[0] + (z - c.poz[2]) * f[1]
  const D = g0(f[0] * gl, f[1] * gl)
  const el = Math.atan2(c.poz[1] - c.cel[1], Math.hypot(c.poz[0] - c.cel[0], c.poz[2] - c.cel[2]))
  const pol = ((c.fov ?? 28) * Math.PI) / 360
  const h = D * Math.tan(Math.atan(((540 - y) / 540) * Math.tan(pol)) - el) - 1.1
  // te same narożniki, z których hasło liczy wierzch drukarki
  const G = [X_DR[0], X_DR[1] + W].flatMap((x) => [-25, 25].map((z) => g0(x, z)))
  return c.poz[1] + (h * (h > 0 ? Math.min : Math.max)(...G)) / D
}

// ───────────────────────── własne dodatki do modelu ─────────────────────────

/** etykieta z czarnym pasem i belką: biała linia jest na niej widoczna od razu (wśród samych kresek kodu ginie) */
const rysujEtykiete = (pelna: boolean, szer: number) => {
  const SK = 150
  const [W, HH] = [szer * SK, SKOK * SK]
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
  // napisy w czarnym pasie: na wąskiej etykiecie ZT411 mniejsze, żeby się nie zeszły
  const czc = (f: number) => `800 ${f}px InterHC, Inter, Arial, sans-serif`
  c.font = czc(100)
  const wolne = R - L - 0.56 * SK - 0.45 * SK
  const f = Math.min(0.78 * SK, (100 * wolne) / (c.measureText('PALETA 0417').width + c.measureText('A12').width))
  const yb = 1.175 * SK + 0.36 * f
  c.font = czc(f)
  c.fillText('PALETA 0417', L + 0.28 * SK, yb)
  c.textAlign = 'right'
  c.fillText('A12', R - 0.28 * SK, yb)
  c.fillStyle = '#15171A'
  const KR: number[] = []
  let x = 11
  for (let i = 0; i < (szer > 8 ? 127 : 67); i++) KR.push(1 + ((x = (x * 31 + 17) % 101) % 4))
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

type Dodane = { XL: number; et: THREE.Texture; czarna: THREE.Texture; rzad: THREE.InstancedMesh; ile: number; brud: THREE.Mesh; film: THREE.Mesh; wegiel: THREE.Mesh }
const DODANE = new WeakMap<Drukarka, Dodane>()
const ZAR = new THREE.Color('#FF9424')
const ZIMNY = new THREE.Color('#6B4527')
const MARTWY = new THREE.Color('#15181B')
const dodane = (d: Drukarka): Dodane => {
  const j = DODANE.get(d)
  if (j) return j
  const XL = xLinii(d.W)
  // rząd punktów grzejnych wzdłuż całego paska (−2,1 … 10,3 + W)
  const ile = Math.round((10.2 + d.W - X0P) / KROK) + 1
  const rzad = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }), ile)
  rzad.frustumCulled = false
  const M = new THREE.Matrix4()
  for (let i = 0; i < ile; i++) {
    rzad.setMatrixAt(i, M.makeScale(0.036, 0.012, 0.05).setPosition(X0P + i * KROK, PY, PZ))
    rzad.setColorAt(i, ZIMNY)
  }
  const plama = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16), new THREE.MeshStandardMaterial({ color: '#0E0C0A', roughness: 0.95 }))
  plama.scale.set(0.11, 0.03, 0.17)
  plama.position.set(XL + 0.01, PY, PZ + 0.02)
  plama.rotation.y = 0.5
  const wegiel = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.014, 10, 40), new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }))
  wegiel.rotation.x = Math.PI / 2
  wegiel.position.set(XL, PY - 0.01, PZ)
  d.glowica.add(rzad, plama, wegiel)
  // mokra warstwa alkoholu na wałku (wałek ma promień 0,75 cm)
  const film = new THREE.Mesh(
    new THREE.CylinderGeometry(0.765, 0.765, 1, 64, 1, true).rotateZ(Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ color: '#A9C4D2', transparent: true, opacity: 0.3, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false })
  )
  d.g.add(film)
  const n: Dodane = { XL, et: rysujEtykiete(false, d.SZ), czarna: rysujEtykiete(true, d.SZ), rzad, ile, brud: plama, film, wegiel }
  const zeruj = () => {
    for (const t of d.tasmy) t.martwe()
    rzad.visible = plama.visible = film.visible = wegiel.visible = false
  }
  zeruj()
  d.poZeruj.push(zeruj)
  DODANE.set(d, n)
  return n
}

/** rząd punktów: moc(x) = jak mocno grzeje punkt w miejscu x (cm); ten z linii nie grzeje, dopóki chory */
const punkty = (d: Drukarka, moc: (x: number) => number, chory = true) => {
  const { rzad, ile, XL } = dodane(d)
  rzad.visible = true
  const c = new THREE.Color()
  for (let i = 0; i < ile; i++) {
    const x = X0P + i * KROK
    rzad.setColorAt(i, chory && Math.abs(x - XL) < 0.04 ? MARTWY : c.copy(ZIMNY).lerp(ZAR, clamp01(moc(x))))
  }
  rzad.instanceColor!.needsUpdate = true
}

/** długa wstęga z drukarki: spada z krawędzi odrywania (z 20,75, y 16,8), kładzie się na podłodze i jedzie na widza */
const WSTEGA = (() => {
  const D = 0.1
  const R = 4.5
  let [z, y, a] = [20.75, 16.8, 0.02]
  let dol = false
  const P: [number, number][] = [[z, y]]
  for (let i = 0; i < 900; i++) {
    const u = i * D
    if (!dol && y <= R * (1 - Math.cos(a)) + 0.08) dol = true
    a = dol ? Math.min(0, a + D / R) : Math.max(-1.3, 0.02 - 0.047 * u - 0.0031 * u * u)
    z += Math.cos(a) * D
    y = Math.max(0.06, y + Math.sin(a) * D)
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
const dluga = (d: Drukarka, p: number, linia: boolean) => {
  const { et, XL } = dodane(d)
  d.etykiety({ posuw: p, wystaje: 1 })
  d.wydruk.ustaw(-1.4, 84, tor2, ET_X, p, 'druk', d.SZ)
  nadruk(d.wydruk, et)
  d.wydruk.martwe(linia ? [XL - ET_X] : [], POL)
}

// ───────────────────────── linia w kadrze i sceny, które się z niej otwierają ─────────────────────────

/** scena rozsuwa się z linii na obie strony */
const zLinii = (t0: number, dl = 0.36) => (t: number) => {
  const x = k(t, t0, t0 + dl, IOQ)
  if (x >= 1) return null
  const w = x * X
  return w < 1 ? 'M0 0Z' : `M${(X - w).toFixed(1)} 0H${(X + w).toFixed(1)}V1080H${(X - w).toFixed(1)}Z`
}
/** pionowa linia od y0 do y1; amp = wychylenie, gdy przeskakuje po niej ładunek */
const Linia: React.FC<{ y0: number; y1: number; gr?: number; amp?: number; t?: number; kol?: string }> = ({ y0, y1, gr = GR, amp = 0, t = 0, kol = '#FFFFFF' }) => {
  if (y1 - y0 < 1) return null
  const n = amp > 0.5 ? 13 : 1
  const kr = Math.floor(t * 24)
  const los = (i: number) => {
    const s = Math.sin(i * 91.7 + kr * 47.3) * 4375.5
    return (s - Math.floor(s)) * 2 - 1
  }
  const P = Array.from({ length: n + 1 }, (_, i) => `${(X + (i % n ? amp * (i % 2 ? 1 : -1) * (0.55 + 0.45 * los(i)) : 0)).toFixed(1)} ${lerp(y0, y1, i / n).toFixed(1)}`)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
      <polyline points={P.join(' ')} fill="none" stroke={kol} strokeWidth={gr} strokeLinejoin="miter" />
    </svg>
  )
}

const linie = (B: Budowa): Koniec => {
  const { T, H } = B
  const { W } = H
  const F = H.z421 ? 1.12 : 1
  const XL = xLinii(W)
  const S = (n: number) => B.S(n)
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  const [ry, rz] = RZAD
  const PUNKT: V3 = [XL, ry, rz]
  const lotL = (t: number, K: Kl[], dryf = 1) => naLinii(XL, lot(t, K, { dryf }))
  const pasek = (c: Kadr): [number, number] => naEkran(c, PUNKT)

  // ═════ 1. Etykiety jadą na widza, na każdej linia w tym samym miejscu ═════
  const zos = T(1, 'zostawia')
  const ALARM = T(1, 'etykietach') + 0.12
  const k1: Kl[] = [
    { t: 0, az: 0, el: 52, d: 12, cel: [0, 0, 54], fov: 34 },
    { t: 0.8, az: 0, el: 36, d: 17, cel: [0, 0.6, 48], fov: 34 },
    { t: 1.5, az: 0, el: 15, d: 54, cel: [0, 9, 26], fov: 30 },
    { t: zos, az: 0, el: 6, d: 100 * F, cel: [0, 20, 2], fov: 28 },
    { t: ALARM + 0.1, az: 0, el: 5, d: 112 * F, cel: [0, 23.4, 0], fov: 28 },
    { t: s2 + 0.3, az: 0, el: 5, d: 110 * F, cel: [0, 23.4, 0], fov: 28 },
  ]
  // linia idzie środkiem szerszego odstępu między słowami i nie dotyka żadnej litery
  const s1 = haslo({ tx: 'BIAŁE  LINIE', ref: wBok(lotL(ALARM + 0.4, k1, 0), H.z421 ? -0.064 : -0.0549), szer: 0.78 })
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = lotL(t, k1)
    panel(d, ['g', null, null, null, null])
    dluga(d, 30 + wysun(t, -0.4, s2, 26 * s2), true)
    s1(d, c, oknoSlowa(t, ALARM + 0.3, s2 - 0.02), TUSZ, { dy: -0.9 * (1 - k(t, ALARM + 0.3, ALARM + 0.56, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno({ tlo: STALOWE, ...cien(c), cien: 0.3 }) } } })
  B.ujecie({ od: ALARM, krag: { p: [XL, 8, 25], dl: 0.36 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: czerwono(cien(c)) } } })
  B.dz('druk', 0, 0.45, { dl: ALARM - 0.1 })
  B.dz('szum', 1.2, 0.5)
  B.dz('wysun', zos, 0.5)
  B.dz('uderzenie', ALARM + 0.3, 1)

  // ═════ 2. Rząd punktów grzeje, jeden nie; pod nim rośnie linia. 3a. Punkt jest brudny ═════
  const rze = T(2, 'rzędem')
  const set = T(2, 'setek')
  const bia = T(2, 'biała')
  const pkt = T(2, 'punkt')
  const nie = T(2, 'nie')
  const bru = T(3, 'brudny')
  const otw = T(3, 'otwórz')
  const k2: Kl[] = [
    { t: s2 - 0.1, az: 0, el: -30, d: 10, cel: [0, ry - 0.1, rz], fov: 28 },
    { t: rze, az: 0, el: -28, d: 7.4, cel: [0, ry - 0.3, rz], fov: 28 },
    { t: set + 0.5, az: 0, el: -17, d: 25, cel: [0, ry - 2.6, rz], fov: 28 },
    { t: bia, az: 0, el: -12, d: 31, cel: [0, ry - 4.6, rz], fov: 28 },
    { t: pkt, az: 0, el: -16, d: 22, cel: [0, ry - 2.2, rz], fov: 28 },
    { t: nie + 0.1, az: 0, el: -24, d: 8.4, cel: [0, ry - 0.5, rz], fov: 28 },
    { t: s3 + 0.1, az: 0, el: -27, d: 6.6, cel: [0, ry - 0.2, rz], fov: 28 },
    { t: bru, az: 0, el: -34, d: 3.5, cel: [0, ry - 0.04, rz], fov: 28 },
    { t: otw + 0.4, az: 0, el: -36, d: 3.1, cel: [0, ry - 0.02, rz], fov: 28 },
  ]
  const DL = (t: number) => wysun(t, set + 0.1, nie + 0.1, 34)
  const spadl = (t: number) => 40 * k(t, s3 - 0.1, s3 + 0.36, IN)
  const glowicaOdSpodu = (d: Drukarka, c: Kadr) => ({ kadr: c, ust: ciemno({ tlo: CIEMNE, cienR: Math.max(5, Math.min(12, odl(c) * 0.6)), cienCel: PUNKT, klucz: [8, 12, 46] as V3, kluczSila: 1.9, niebo: 0.75, otoczenie: 0.55 }) })
  B.ujecie({
    od: s2 - 0.08,
    sc: zLinii(s2 - 0.08),
    poza: (d, t) => {
      samaGlowica(d, KAT)
      dodane(d).brud.visible = true
      d.brud(-9)
      // fala zapala punkty od linii na boki, potem grzeją w rytm druku
      const f = k(t, rze - 0.06, rze + 0.5, (v) => v) * 9
      const gas = 1 - k(t, s3 + 0.1, s3 + 0.5)
      punkty(d, (x) => gas * k(f, Math.abs(x - XL), Math.abs(x - XL) + 0.5) * (0.86 + 0.14 * Math.sin(t * 40 + x * 9)))
      const L = DL(t)
      const y0 = spadl(t)
      if (L > 0.1 && y0 < 39) {
        d.tasmy[0].ustaw(0, L, (s) => [rz + 0.04, ry - 0.03 - y0 - s], ET_X, L + 0.2, 'kod', d.SZ)
        nadruk(d.tasmy[0], dodane(d).czarna)
        d.tasmy[0].martwe([XL - ET_X], POL)
      }
      return glowicaOdSpodu(d, lotL(t, k2))
    },
  })
  B.napis('rząd małych punktów', rze + 0.02, bia - 0.1, { y: 64 })
  B.podpis('nie grzeje', PUNKT, nie - 0.04, s3 - 0.04, -420, 250)
  B.podpis('brud', PUNKT, bru - 0.04, otw - 0.12, -330, 250)
  B.dz('szum', s2 - 0.04, 0.5)
  B.dz('prad', rze, 0.45)
  B.dz('druk', set + 0.1, 0.4, { dl: nie - set })
  B.dz('lampka', nie, 0.8)
  B.dz('wysun', s3 + 0.1, 0.4)
  B.dz('dotyk', bru, 0.7)

  // ═════ 3b–4. Pokrywa, głowica, taśma i etykiety; metalowa rama. Jedno ujęcie ═════
  const pok = T(3, 'pokrywę')
  const pod = T(3, 'podnieś')
  const wyj = T(3, 'wyjmij')
  const tas = T(3, 'taśmę')
  const ety = T(3, 'etykiety')
  const met = T(4, 'metalowej')
  const lad = T(4, 'ładunek')
  const rak = T(4, 'rąk')
  const glo = T(4, 'głowicę')
  /** metalowa ściana mechanizmu (lewa ścianka komory), pod torem etykiet */
  const RAMA: V3 = [SCIANA, 10.4, 12.5]
  const k3: Kl[] = [
    { t: otw - 0.1, az: 14, el: 9, d: 90 * F, cel: [1 + W / 2, 18, 2], fov: 28 },
    { t: pok + 0.25, az: 32, el: 12, d: 76 * F, cel: [2 + W / 2, 19, 4], fov: 28 },
    { t: pod + 0.2, az: 46, el: 13, d: 56 * F, cel: [3 + W / 2, 19, 8], fov: 28 },
    { t: tas, az: 54, el: 14, d: 52 * F, cel: [4 + W / 2, 20, 8], fov: 28 },
    { t: ety + 0.2, az: 52, el: 15, d: 52 * F, cel: [4 + W / 2, 17, 6], fov: 28 },
    { t: met + 0.2, az: 56, el: 10, d: 42 * F, cel: [RAMA[0] + 5.5, RAMA[1] + 2.4, RAMA[2]], fov: 28 },
    { t: lad, az: 53, el: 9, d: 39 * F, cel: [RAMA[0] + 5.5, RAMA[1] + 2.6, RAMA[2] + 1], fov: 28 },
    { t: rak + 0.2, az: 49, el: 6, d: 36 * F, cel: [RAMA[0] + 5.8, RAMA[1] + 3, RAMA[2] + 2], fov: 28 },
    { t: glo + 0.1, az: 36, el: -18, d: 25, cel: [XL + 1.6, ry - 0.2, rz - 0.6], fov: 28 },
    { t: s5 + 0.3, az: 28, el: -21, d: 24, cel: [XL + 1.2, ry, rz - 0.4], fov: 28 },
  ]
  const poza3 = (d: Drukarka, t: number) => {
    d.otworz(k(t, otw + 0.06, pok + 0.4, IOQ))
    const o = k(t, pod - 0.02, pod + 0.46, IO)
    otwarta(d, o)
    panel(d, ['g', null, null, null, null])
    const wt = k(t, wyj + 0.06, tas + 0.5, IN)
    if (wt < 1) {
      d.barwiaca({ kat: NAW_KAT * o })
      przesunTasme(d, 60 * wt)
    }
    // koniec etykiet cofa się spod głowicy, dopiero potem rolka zjeżdża w prawo przez otwarte drzwi
    const cof = k(t, tas + 0.1, ety + 0.04, IO)
    const we = k(t, ety - 0.02, ety + 0.56, IN)
    if (we < 1) {
      const w = lerp(3.4, -14, cof)
      d.etykiety({ posuw: 10.8 + w - 3.4, wystaje: w, bok: 70 * we, ugiecie: 0.8 })
      nadruk(d.wydruk, dodane(d).et)
      d.wydruk.martwe([XL - ET_X], POL)
      // prowadnica przy czujniku należy do drukarki: zostaje na miejscu
      d.prowadnica.position.x = ET_X + d.SZ
    } else {
      d.tasma.g.visible = d.wydruk.g.visible = false
      d.rolka.visible = false
    }
    d.brud(-9)
    const c0 = lot(t, k3)
    // na słowo „głowicę” punkt głowicy staje dokładnie pod linią
    const c = wBok(c0, (k(t, rak, glo) * (X - naEkran(c0, PUNKT)[0])) / 1920)
    return { kadr: c, ust: jasno({ tlo: STALOWE, ...cien(c), podloga: t < tas }) }
  }
  const ODT = otw - 0.1
  B.ujecie({ od: ODT, sc: zLinii(ODT), poza: poza3 })
  B.napis('taśma i etykiety na bok', wyj + 0.1, s4 - 0.02, { x: 520, y: 950 })
  B.podpis('najpierw metalowa rama', RAMA, met - 0.06, lad - 0.14, -470, -330)
  B.dz('szum', ODT + 0.04, 0.4)
  B.dz('pokrywa', pok + 0.1, 0.8)
  B.dz('dzwignia', pod + 0.16, 0.9)
  B.dz('wysun', tas, 0.6)
  B.dz('nasun', ety + 0.2, 0.7)
  B.dz('dotyk', met, 0.9)
  // ładunek przeskakuje po linii i z niej w ramę
  B.N.push({
    od: lad - 0.1,
    doo: s5 - 0.1,
    el: (t, c) => {
      const [x, y] = naEkran(c, RAMA)
      const we = k(t, lad - 0.06, lad + 0.22, OUT)
      const wy = k(t, s5 - 0.3, s5 - 0.12, IN)
      const [gx, gy] = naEkran(c, PUNKT)
      const fala = (a: number, i: number) => ({ r: 20 + 190 * k(t, a + i * 0.16, a + 0.6 + i * 0.16, OUT), o: t > a ? 1 - k(t, a + 0.2 + i * 0.16, a + 0.6 + i * 0.16) : 0 })
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          {[0, 1].map((i) => <circle key={i} cx={x} cy={y} r={fala(lad, i).r} fill="none" stroke={ZOLTE} strokeWidth={10} opacity={fala(lad, i).o} />)}
          {[0, 1].map((i) => <circle key={`g${i}`} cx={gx} cy={gy} r={fala(glo, i).r} fill="none" stroke={CZERW} strokeWidth={12} opacity={fala(glo, i).o} />)}
          <g transform={`translate(506 124) scale(${0.5 * we * (1 + 0.12 * drga(t, glo, 5, 6))})`} opacity={1 - wy}>
            <circle r={118} fill={ZOLTE} />
            <path d="M22 -78L-44 14H-4L-22 78L44 -18H4Z" fill={TUSZ} />
          </g>
        </svg>
      )
    },
  })
  B.napis('ładunek szkodzi głowicy', lad + 0.1, s5 - 0.1)
  B.dz('prad', lad, 0.6)
  B.dz('lampka', glo, 1)
  B.dz('prasa', glo, 0.5)

  // ═════ 5. Patyczek ściera linię: za nim kadr jest czysty ═════
  const alk = T(5, 'alkoholem')
  const bra = T(5, 'brązowy')
  const odk = T(5, 'od')
  const CA = T(5, 'przetrzyj') - 0.32
  const CB = T(5, 'końca', 2) + 0.06
  const F5 = H.z421 ? 1.3 : 1
  const k5: Kl[] = [
    { t: s5 - 0.1, az: 0, el: -30, d: 11, cel: [0, ry - 0.4, rz], fov: 28 },
    { t: CA, az: 0, el: -25, d: 18, cel: [0, ry + 0.5, rz], fov: 28 },
    // ZT421: głowica o 6,7 cm dłuższa w prawo od linii, więc kamera dalej
    { t: CB, az: 0, el: -13, d: 32 * F5, cel: [0, ry + 4.6, rz], fov: 28 },
    { t: s6 + 0.3, az: 0, el: -12, d: 33 * F5, cel: [0, ry + 4.8, rz], fov: 28 },
  ]
  const r5 = lotL(CB + 0.4, k5, 0)
  const s5w = haslo({ tx: 'CZYSTO', ref: r5, szer: 0.66, gora: nadLinia(r5, 10, 385, W), gl: 10 })
  const p5 = (d: Drukarka, t: number): Kadr => {
    samaGlowica(d, KAT)
    const x = czyscGlowice(d, t, CA, CB)
    dodane(d).brud.visible = x < XL
    punkty(d, () => 0, x < XL)
    return lotL(t, k5)
  }
  // tak samo jak w czyscGlowice
  const xWaty = (t: number) => lerp(-2.6, 10.7 + W, k(t, CA, CB, Easing.bezier(0.45, 0.05, 0.55, 0.95)))
  const granica = (t: number) => naEkran(lotL(t, k5), [xWaty(t), ry, rz])[0]
  const BRAZ: V3 = [XL + 3.6, ry, rz]
  let STARTA = CA
  while (xWaty(STARTA) < XL) STARTA += 1 / 240
  let MIJA = STARTA
  while (xWaty(MIJA) < BRAZ[0] - 0.7) MIJA += 1 / 240
  B.ujecie({ od: s5 - 0.08, sc: zLinii(s5 - 0.08), poza: (d, t) => glowicaOdSpodu(d, p5(d, t)) })
  B.ujecie({
    od: CA - 0.1,
    sc: (t) => {
      const g = granica(t)
      return t > CB + 0.02 || g >= 1920 ? null : g <= 1 ? 'M0 0Z' : `M0 0H${g.toFixed(1)}V1080H0Z`
    },
    poza: (d, t) => {
      const c = p5(d, t)
      s5w(d, c, oknoSlowa(t, CB + 0.04, s6 - 0.04), TUSZ, { dy: -0.5 * (1 - k(t, CB + 0.04, CB + 0.3, OUT)) })
      return { kadr: c, ust: jasno({ podloga: false, cienR: 12, cienCel: PUNKT, klucz: [8, 18, 46], niebo: 1.5, otoczenie: 0.6 }) }
    },
  })
  B.napis('alkohol izopropylowy 99,7%', alk - 0.04, bra - 0.12)
  B.podpis('brązowy pasek', BRAZ, bra - 0.04, Math.min(odk - 0.06, MIJA - 0.12), 130, 190)
  B.napis('od końca do końca', odk - 0.04, CB - 0.06)
  B.dz('szum', s5 - 0.04, 0.4)
  B.dz('wysun', CA + 0.2, 0.5)
  B.dz('syk', STARTA, 0.5)
  B.dz('klik', STARTA, 0.9)
  B.dz('uderzenie', CB + 0.06, 0.8)

  // ═════ 6. Wałek; alkohol wysycha w tej samej kolejności, w której go nałożono ═════
  const obr = T(6, 'obracaj')
  const pcz = T(6, 'poczekaj')
  const WA = T(6, 'też') - 0.1
  const WB = pcz - 0.02
  const SCH: [number, number] = [pcz + 0.3, s7 - 0.25]
  const [WX0, WX1] = [-2.0, 10.4 + W]
  const k6: Kl[] = [
    { t: s6 - 0.1, az: 44, el: 20, d: 34 * F, cel: [XL + 1, 16.8, 17.5], fov: 28 },
    { t: WA + 0.3, az: 32, el: 25, d: 26 * F, cel: [XL + 1, 16.3, 19.2], fov: 28 },
    { t: WB, az: 24, el: 26, d: 24 * F, cel: [XL + 2, 16.3, 19.4], fov: 28 },
    { t: s7 + 0.3, az: 12, el: 24, d: 21 * F, cel: [XL + 1.6, 16.2, 19.4], fov: 28 },
  ]
  B.ujecie({
    od: s6 - 0.08,
    krag: { p: [XL + 4, ry, rz], dl: 0.4 },
    poza: (d, t) => {
      d.otworz(1)
      otwarta(d, 1)
      d.tasma.g.visible = d.wydruk.g.visible = false
      d.rolka.visible = d.wieszak.visible = false
      const x = czyscWalek(d, t, WA, WB)
      const { film } = dodane(d)
      const [a, b] = [lerp(WX0, WX1, k(t, SCH[0], SCH[1], (v) => v)), Math.min(WX1, x)]
      film.visible = b - a > 0.05 && t > WA
      film.scale.x = Math.max(0.01, b - a)
      film.position.set((a + b) / 2, d.WALEK[1], d.WALEK[2])
      const c = lot(t, k6)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.napis('obracaj wałek ręką', obr - 0.04, pcz - 0.1)
  B.napis('aż wyschnie', T(6, 'aż') - 0.04, s7 - 0.12)
  B.dz('szum', s6, 0.4)
  B.dz('pokretlo', obr, 0.6)
  B.dz('syk', SCH[0] + 0.1, 0.4)

  // ═════ 7. Test: PAUSE przy włączaniu, potem piętnaście etykiet ═════
  const wyd = T(7, 'wydrukuje')
  const PODZ = wyd + 0.02
  startPrzyciskiem(B, { a: s7 - 0.06, b: PODZ, wyl: T(7, 'wyłącz') + 0.1, hold: T(7, 'przytrzymaj') + 0.1, wl: T(7, 'włącz') + 0.12, pusc: PODZ + 1, guz: [0], krag: { p: [XL + 2, 16.3, 19.6], dl: 0.4 } })
  // przycisk zostaje wciśnięty do końca ujęcia, ramka kończy się razem z nim
  for (const r of B.R) if (r.doo === PODZ + 1) r.doo = PODZ - 0.2
  B.napis('przytrzymaj PAUSE', T(7, 'przytrzymaj') - 0.04, PODZ - 0.4, { x: 1440, y: 20, rozm: 56 })
  B.napis('wyłącz', T(7, 'wyłącz') - 0.02, T(7, 'przytrzymaj') - 0.1, { x: 480, y: 20, rozm: 56 })
  B.napis('włącz', T(7, 'włącz') - 0.02, PODZ - 0.4, { x: 480, y: 20, rozm: 56 })
  const zni = T(8, 'zniknęła')
  const got = T(8, 'gotowe')
  const LECI: [number, number] = [wyd + 0.06, s8 + 0.06]
  const k7: Kl[] = [
    { t: wyd, az: 0, el: 9, d: 80 * F, cel: [0, 15, 12], fov: 28 },
    { t: s8 - 0.1, az: 0, el: 13, d: 76 * F, cel: [0, 14, 14], fov: 28 },
    { t: zni, az: 0, el: 44, d: 18, cel: [0, 0.4, 47], fov: 34 },
    { t: got + 0.3, az: 0, el: 52, d: 13.5, cel: [0, 0, 51], fov: 34 },
  ]
  const P7 = (t: number) => 2.7 + wysun(t, LECI[0], LECI[1], 15 * SKOK)
  B.ujecie({
    od: wyd,
    krag: { p: H.GUZ(0), dl: 0.36 },
    poza: (d, t) => {
      panel(d, ['g', null, null, null, null])
      dluga(d, P7(t), false)
      const c = lotL(t, k7)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  const licznik = (t: number) => Math.max(1, Math.min(15, Math.ceil((P7(t) - 2.7) / SKOK - 0.02)))
  B.N.push({
    od: wyd + 0.12,
    doo: s8 + 0.3,
    el: (t) => {
      const we = k(t, wyd + 0.12, wyd + 0.36, OUT)
      const wy = k(t, s8 + 0.12, s8 + 0.28, IN)
      return (
        <div style={{ position: 'absolute', left: 50, top: 350, width: 380, textAlign: 'center', color: TUSZ, opacity: we * (1 - wy), transform: `translateX(${-60 * (1 - we)}px)` }}>
          <div style={{ fontSize: 290, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{licznik(t)}</div>
          <div style={{ fontSize: 56, fontWeight: 700, letterSpacing: '-0.022em' }}>{licznik(t) === 1 ? 'etykieta' : licznik(t) < 5 ? 'etykiety' : 'etykiet'}</div>
        </div>
      )
    },
  })
  B.dz('druk', LECI[0], 0.45, { dl: LECI[1] - LECI[0] })
  B.dz('licznik', LECI[0] + 0.1, 0.4)
  B.dz('klik', LECI[1], 0.8)

  // ═════ 8. Linii nie ma: GOTOWE; czyszczenie przy nowej rolce taśmy ═════
  // w miejscu linii przez chwilę stoi tylko jej ślad
  B.N.push({
    od: s8 + 0.2,
    doo: got,
    el: (t) => (
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, s8 + 0.2, s8 + 0.4) * (1 - k(t, got - 0.4, got - 0.14)) }}>
        <rect x={X - 22} y={-10} width={44} height={1100} fill="none" stroke={ZIEL} strokeWidth={9} strokeDasharray="30 22" strokeDashoffset={-t * 60} />
      </svg>
    ),
  })
  B.napis('linii nie ma', zni - 0.1, got - 0.2, { x: 1705, y: 64 })
  const ZGOT = got - 0.14
  const czy = T(8, 'głowicę')
  const rol = T(8, 'nowej')
  const MECH = czy + 0.12
  const k8: Kl[] = [
    { t: ZGOT, az: 0, el: 5, d: 108 * F, cel: [0, 23.4, 0], fov: 28 },
    { t: MECH + 0.4, az: 0, el: 5, d: 113 * F, cel: [0, 23.4, 0], fov: 28 },
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lotL(got + 0.3, k8, 0), szer: 0.74 })
  B.ujecie({
    od: ZGOT,
    krag: { p: [XL, 0, 50], dl: 0.36 },
    poza: (d, t) => {
      panel(d, ['g', null, null, null, null])
      dluga(d, P7(t) + wysun(t, got, MECH + 0.3, 14), false)
      const c = lotL(t, k8)
      s8w(d, c, oknoSlowa(t, ZGOT + 0.24, MECH + 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZGOT + 0.24, ZGOT + 0.5, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, cien(c)) }
    },
  })
  const k8b: Kl[] = [
    { t: MECH, az: 22, el: -4, d: 46 * F, cel: [3 + W / 2, 19.4, 12], fov: 28 },
    { t: rol, az: 32, el: 3, d: 50 * F, cel: [3 + W / 2, 21, 9], fov: 28 },
    { t: s9 + 0.2, az: 44, el: 9, d: 54 * F, cel: [3.5 + W / 2, 22, 7], fov: 28 },
  ]
  B.ujecie({
    od: MECH,
    krag: { p: [XL, ry, rz], dl: 0.38 },
    poza: (d, t) => {
      d.obudowa(false)
      d.czesci.sciana.visible = true
      d.rolka.visible = d.wieszak.visible = false
      d.tasma.g.visible = d.wydruk.g.visible = false
      otwarta(d, 1)
      czyscGlowice(d, t, MECH + 0.26, rol + 0.14)
      const w = lerp(40, 0, k(t, rol - 0.02, rol + 0.5, Easing.bezier(0.2, 0, 0.25, 1)))
      d.barwiaca({ folia: false, rolka: t > rol - 0.02, gilza: false, kat: NAW_KAT })
      d.rolkaK.position.x += w
      d.rolkaK.rotation.x += 0.05 * w
      const c = lot(t, k8b)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.napis('przy każdej nowej rolce taśmy', T(8, 'przy') - 0.02, s9 - 0.14)
  B.dz('szum', s8 + 0.2, 0.5)
  B.dz('lampka', ZGOT, 0.9)
  B.dz('uderzenie', ZGOT + 0.26, 0.9)
  B.dz('szum', MECH + 0.02, 0.4)
  B.dz('wysun', MECH + 0.5, 0.4)
  B.dz('nasun', rol + 0.3, 0.8)

  // ═════ 9. Linia wraca dokładnie w to samo miejsce: spalony punkt ═════
  const lin = T(9, 'linia')
  const zaw = T(9, 'zawsze')
  const tym = T(9, 'tym')
  const ten = T(9, 'ten')
  const spa = T(9, 'spalony')
  const wym = T(9, 'wymienić')
  const zgl = T(9, 'zgłoś')
  const SK = [lin, zaw, tym + 0.06]
  const k9: Kl[] = [
    { t: s9 - 0.1, az: 0, el: 42, d: 30, cel: [0, 0, 47], fov: 34 },
    { t: lin + 0.2, az: 0, el: 46, d: 25, cel: [0, 0, 48], fov: 34 },
    { t: ten + 0.3, az: 0, el: 50, d: 22, cel: [0, 0, 49], fov: 34 },
  ]
  B.ujecie({
    od: s9 - 0.04,
    krag: { p: [XL + 2, 26, 6], dl: 0.36 },
    poza: (d, t) => {
      dluga(d, 2.7 + SK.reduce((s, a) => s + wysun(t, a - 0.16, a + 0.1, SKOK), 0), true)
      const c = lotL(t, k9)
      return { kadr: c, ust: czerwono({ ...cien(c), cien: 0.3 }) }
    },
  })
  B.napis('zawsze w tym miejscu', zaw - 0.04, ten - 0.12, { x: 350, rozm: 56 })
  B.dz('szum', s9, 0.4)
  for (const a of SK) {
    B.dz('wysun', a - 0.04, 0.4)
    B.dz('uderzenie', a + 0.1, a === lin ? 1 : 0.55)
  }
  const k9b: Kl[] = [
    { t: ten - 0.1, az: 0, el: -24, d: 13, cel: [0, ry - 0.7, rz], fov: 28 },
    { t: spa + 0.1, az: 0, el: -31, d: 4.4, cel: [0, ry - 0.08, rz], fov: 28 },
    { t: wym - 0.1, az: 0, el: -32, d: 4, cel: [0, ry - 0.06, rz], fov: 28 },
    { t: zgl + 0.3, az: 0, el: -22, d: 25, cel: [0, ry - 0.4, rz], fov: 28 },
  ]
  B.ujecie({
    od: ten - 0.08,
    sc: zLinii(ten - 0.08),
    poza: (d, t) => {
      samaGlowica(d, KAT)
      const f = 13 * k(t, wym, wym + 0.7, (v) => v)
      punkty(d, (x) => (0.86 + 0.14 * Math.sin(t * 40 + x * 9)) * (1 - k(f, Math.abs(x - XL), Math.abs(x - XL) + 0.6)))
      const { wegiel } = dodane(d)
      wegiel.visible = t > spa - 0.06
      wegiel.scale.setScalar(Math.max(0.01, lerp(2.4, 1, k(t, spa - 0.06, spa + 0.2, OUT)) * (1 + 0.1 * drga(t, spa + 0.2, 4, 5))))
      return glowicaOdSpodu(d, lotL(t, k9b))
    },
  })
  B.podpis('spalony punkt', PUNKT, spa - 0.04, wym - 0.14, -430, 250)
  B.napis('głowica do wymiany', wym - 0.04, zgl - 0.16)
  B.dz('szum', ten - 0.04, 0.4)
  B.dz('lampka', spa, 1)
  B.dz('prasa', wym + 0.2, 0.5)

  // ═════ linia w kadrze ═════
  B.N.unshift(
    {
      od: zos - 0.1,
      doo: STARTA + 0.3,
      el: (t, c) => {
        let y0 = 0
        let y1 = 1080
        if (t < ALARM) {
          // wychodzi z etykiety w górę i w dół
          const u = k(t, zos - 0.1, zos + 0.36, IOQ)
          y0 = lerp(760, 0, u)
          y1 = lerp(760, 1080, u)
        } else if (t > s2 + 0.2 && t < ODT + 0.1) {
          // linia chowa się w punkcie i wyrasta z niego razem z etykietą
          const [, py] = pasek(lotL(t, k2))
          y0 = lerp(0, py, k(t, s2 + 0.2, s2 + 0.55, IOQ)) * (1 - k(t, ODT - 0.16, ODT + 0.08, IN))
          const dol = naEkran(lotL(t, k2), [XL, ry - 0.03 - DL(t), rz + 0.04])[1]
          y1 = t < rze ? lerp(1080, py, k(t, s2 + 0.2, s2 + 0.6, IOQ)) : Math.min(1080, dol)
        } else if (t > STARTA) {
          const [, py] = pasek(c)
          const u = k(t, STARTA, STARTA + 0.24, OUT)
          return (
            <>
              <Linia y0={-2} y1={lerp(py, -4, u)} />
              <Linia y0={lerp(py, 1084, u)} y1={1082} />
            </>
          )
        }
        const amp = 46 * k(t, lad, lad + 0.1) * (1 - k(t, glo, glo + 0.3))
        return <Linia y0={y0} y1={y1} t={t} amp={amp} />
      },
    },
    {
      od: lin - 0.16,
      doo: zgl,
      el: (t) => {
        const py = pasek(lotL(t, k9b))[1]
        const y0 = t < ten + 0.2 ? 0 : lerp(0, py, k(t, ten + 0.2, ten + 0.5, IOQ))
        const y1 = lerp(0, 1080, k(t, lin - 0.16, lin + 0.1, IN)) * (1 - k(t, zgl - 0.3, zgl - 0.12, IN)) + y0 * k(t, zgl - 0.3, zgl - 0.12, IN)
        return <Linia y0={y0} y1={y1} gr={GR} />
      },
    }
  )

  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: PUNKT })
  return q
}

export const Zt411BialeLinie = utworzFilm('ZT411', linie)
export const Zt421BialeLinie = utworzFilm('ZT421', linie)
