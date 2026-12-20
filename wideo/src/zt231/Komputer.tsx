import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, LEWE, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { wysun } from './Docisk'
import { Kabel, ZL } from './dodatki'
import { CZERW, IOQ, SPR, jasno, lot, type Kl } from './Film'
import { NIEB } from './Kreski'
import { ET_X, SKOK, plotno, tekstura, tor, type Drukarka } from './model'
import type { StanPC } from './opcje'
import { ZIEL, ZOLTE, cien, haslo, oknoSlowa, panel, scenaKoncowa, trzymaj, utworzFilm, zalane, type Budowa, type Koniec, type St } from './Zestaw'

// ZT111: komputer nie widzi drukarki.
// Motyw: paczki danych. Etykieta na ekranie rozpada się na kwadraty, kwadraty jadą kablem USB do drukarki. Tam, gdzie jest
// awaria, wypadają i rosną w stertę. Na końcu z tych samych kwadratów składa się wydrukowana etykieta.

// ───────────────────────── stanowisko: monitor za drukarką, z lewej; kabel z jego boku do gniazda USB drukarki ─────────────────────────

const OB = -0.85
const MON: V3 = [-34, 0, -80]
const E = new THREE.Vector3(Math.cos(OB), 0, -Math.sin(OB)) // w prawo, patrząc na ekran
const F = new THREE.Vector3(Math.sin(OB), 0, Math.cos(OB)) // od ekranu do widza
const AZ_E = (OB * 180) / Math.PI // kamera na wprost ekranu
/** punkt w układzie monitora (x od środka ekranu, y od blatu, z przed ekranem) */
const mon = (x: number, y: number, z = 0): V3 => [MON[0] + E.x * x + F.x * z, y, MON[2] + E.z * x + F.z * z]
const GN_X = 24.15 // lico gniazd USB na prawym boku monitora
const GN_Y = [16, 20.4] // gniazdo z kablem i puste
const S0 = 1.8 // bok paczki na kablu
/** środek etykiety pokazywanej na ekranie; 10 × 5 pól po 3,4 cm */
const ETY = { y: 22.9, a: 3.4, nx: 10, ny: 5 }
const USB = ZL.usb
const GORA = new THREE.Vector3(0, 1, 0)
const Q_MON = new THREE.Quaternion().setFromAxisAngle(GORA, OB)
const wek = (p: V3) => new THREE.Vector3(...p)

type Koncowka = { p: THREE.Vector3; q: THREE.Quaternion }
const Q_GN = new THREE.Quaternion().setFromAxisAngle(GORA, Math.atan2(E.x, E.z)) // oś wtyczki (+z = kabel) na zewnątrz monitora
const Q_PLASKO = Q_GN.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2))
/** wtyczka w gnieździe monitora, wysunięta o wys cm */
const wGniezdzie = (wys = 0, i = 0): Koncowka => ({ p: wek(mon(GN_X + wys, GN_Y[i])), q: Q_GN })
const HUB0 = wek(mon(GN_X + 20, 1.05))
const miedzy = (a: Koncowka, b: Koncowka, x: number, luk = 0): Koncowka => ({ p: a.p.clone().lerp(b.p, x).add(new THREE.Vector3(0, luk * Math.sin(Math.PI * x), 0)), q: a.q.clone().slerp(b.q, x) })

// ───────────────────────── własne części (raz na model) ─────────────────────────

type Czesci = {
  kostki: THREE.InstancedMesh
  kulki: THREE.InstancedMesh
  mat: THREE.MeshPhysicalMaterial
  matK: THREE.MeshPhysicalMaterial
  pola: THREE.Mesh[]
  wtykA: THREE.Group
  wtykO: THREE.Group
  hub: THREE.Group
  ogon: Kabel
  slot: THREE.Mesh
  brak: THREE.Mesh
  ster: THREE.Group
  sterZPL: THREE.Mesh
  obcy: THREE.Group
  ustawienia: THREE.Mesh[]
  komp: THREE.Group[]
}
const pamiec = new WeakMap<Drukarka, Czesci>()
const F_ = (w: number, r: number) => `${w} ${r}px InterHC, Inter, Arial, sans-serif`

/** etykieta 10 × 5 cm: ta sama na ekranie i na wydruku */
const rysujEtykiete = () => {
  const pl = plotno(2000, 1000)
  const c = pl.getContext('2d')!
  c.fillStyle = '#FBFBF8'
  c.fillRect(0, 0, 2000, 1000)
  c.fillStyle = '#15171A'
  c.font = F_(750, 190)
  c.fillText('PALETA 0417', 90, 225)
  c.textAlign = 'right'
  c.font = F_(750, 205)
  c.fillText('A12', 1910, 232)
  c.textAlign = 'left'
  c.font = F_(500, 84)
  c.fillText('Magazyn A  ·  regał 12', 96, 352)
  c.fillRect(90, 410, 1820, 10)
  let x = 11
  const w = Array.from({ length: 67 }, () => 1 + ((x = (x * 31 + 17) % 101) % 4))
  const j = 1700 / w.reduce((a, b) => a + b, 0)
  let px = 150
  w.forEach((s, i) => {
    if (i % 2 === 0) c.fillRect(px, 472, s * j, 350)
    px += s * j
  })
  c.textAlign = 'center'
  c.font = F_(500, 78)
  c.fillText('0417 2231 0098', 1000, 925)
  return tekstura(pl)
}
/** wydruk ustawień po przytrzymaniu FEED + CANCEL: etykieta z konfiguracją i druga z siecią */
const rysujUstawienia = (nag: string, w: [string, string][]) => {
  const pl = plotno(2000, 1020)
  const c = pl.getContext('2d')!
  c.fillStyle = '#FBFBF8'
  c.fillRect(0, 0, 2000, 1020)
  c.fillStyle = '#15171A'
  c.textAlign = 'center'
  c.font = '700 92px Menlo, "Courier New", monospace'
  c.fillText(nag, 1000, 130)
  c.fillRect(110, 168, 1780, 8)
  c.textAlign = 'left'
  c.font = '700 74px Menlo, "Courier New", monospace'
  w.forEach(([a, b], i) => {
    c.fillText(a, 110, 268 + i * 94)
    c.fillText(b, 1050, 268 + i * 94)
  })
  return tekstura(pl)
}
/** napis w dwóch wierszach na kwadracie */
const rysujNapis = (w: [string, number, number][], kol: string, ramka = false) => {
  const pl = plotno(840, 840)
  const c = pl.getContext('2d')!
  c.fillStyle = c.strokeStyle = kol
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (const [tx, r, y] of w) {
    c.font = F_(750, r)
    c.fillText(tx, 420, y)
  }
  if (ramka) {
    c.lineWidth = 16
    c.lineCap = 'round'
    c.setLineDash([54, 46])
    c.beginPath()
    c.roundRect(14, 14, 812, 812, 70)
    c.stroke()
  }
  return tekstura(pl)
}

const czesci = (d: Drukarka): Czesci => {
  const jest = pamiec.get(d)
  if (jest) return jest
  const siatka = (g: THREE.BufferGeometry, m: THREE.Material, r: THREE.Object3D, p: V3 = [0, 0, 0]) => {
    const s = new THREE.Mesh(g, m)
    s.castShadow = s.receiveShadow = true
    s.position.set(...p)
    r.add(s)
    return s
  }
  const mat = new THREE.MeshPhysicalMaterial({ color: NIEB, roughness: 0.42, clearcoat: 0.25 })
  const matK = mat.clone()
  const kostki = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 3, 0.11), mat, 300)
  const kulki = new THREE.InstancedMesh(new THREE.SphereGeometry(0.56, 28, 20), matK, 80)
  for (const m of [kostki, kulki]) {
    m.castShadow = m.receiveShadow = true
    m.frustumCulled = false
    d.g.add(m)
  }
  // pola etykiety: przód z kawałkiem nadruku, tył przezroczysty (widać niebieską paczkę)
  const et = new THREE.MeshBasicMaterial({ map: rysujEtykiete(), toneMapped: false })
  const pola = Array.from({ length: ETY.nx * ETY.ny }, (_, i) => {
    const [c, r] = [i % ETY.nx, Math.floor(i / ETY.nx)]
    const g = new THREE.PlaneGeometry(1, 1)
    const uv = g.attributes.uv as THREE.BufferAttribute
    for (let j = 0; j < 4; j++) uv.setXY(j, (c + uv.getX(j)) / ETY.nx, (ETY.ny - 1 - r + uv.getY(j)) / ETY.ny)
    const m = new THREE.Mesh(g, et)
    d.g.add(m)
    return m
  })
  // ── USB: wtyczki typu A i moduł z dwoma gniazdami na boku monitora
  const stal = d.mat.stal
  const czarny = new THREE.MeshStandardMaterial({ color: '#17191C', roughness: 0.55 })
  const czern = new THREE.MeshStandardMaterial({ color: '#050607', roughness: 0.9 })
  const bialy = new THREE.MeshPhysicalMaterial({ color: '#EEF1F3', roughness: 0.4, clearcoat: 0.2 })
  const wtyk = () => {
    const g = new THREE.Group() // początek układu: lico gniazda, kabel wychodzi w +z
    siatka(new RoundedBoxGeometry(0.46, 1.2, 1.5, 3, 0.05), stal, g, [0, 0, -0.45])
    for (const y of [-0.28, 0.28]) siatka(new THREE.BoxGeometry(0.48, 0.2, 0.22), czern, g, [0, y, -0.62]).castShadow = false
    siatka(new RoundedBoxGeometry(0.95, 1.65, 2.8, 4, 0.24), czarny, g, [0, 0, 1.5])
    siatka(new THREE.CylinderGeometry(0.28, 0.42, 1.0, 20).rotateX(Math.PI / 2), czarny, g, [0, 0, 3.2])
    d.g.add(g)
    return g
  }
  const gniazda = new THREE.Group()
  siatka(new RoundedBoxGeometry(1.4, 9, 1.3, 3, 0.16), d.mat.grafit, gniazda, [23.4, 18.2, -0.05])
  for (const y of GN_Y) {
    siatka(new RoundedBoxGeometry(0.16, 1.5, 0.72, 2, 0.06), stal, gniazda, [24.08, y, -0.05])
    siatka(new THREE.BoxGeometry(0.02, 1.26, 0.5), czern, gniazda, [24.165, y, -0.05]).castShadow = false
    siatka(new THREE.BoxGeometry(0.02, 1.0, 0.16), bialy, gniazda, [24.18, y, -0.17]).castShadow = false
  }
  d.op.monitor.add(gniazda)
  const hub = new THREE.Group() // oś +z = w stronę kabla drukarki
  siatka(new RoundedBoxGeometry(3.6, 1.9, 9, 4, 0.35), bialy, hub)
  for (let i = 0; i < 3; i++) {
    siatka(new RoundedBoxGeometry(1.5, 0.1, 0.74, 2, 0.04), stal, hub, [0, 0.93, -2.6 + i * 2.6])
    siatka(new THREE.BoxGeometry(1.24, 0.02, 0.5), czern, hub, [0, 0.99, -2.6 + i * 2.6]).castShadow = false
  }
  d.g.add(hub)
  const ogon = new Kabel(0.24, czarny, 70)
  d.g.add(ogon.m)
  // ── „sterownik”: puste miejsce w oknie i dwa klocki, kwadratowy pasuje, okrągły nie
  const plaski = (m: THREE.Texture, a: number) => new THREE.Mesh(new THREE.PlaneGeometry(a, a), new THREE.MeshBasicMaterial({ map: m, transparent: true, toneMapped: false, depthWrite: false }))
  const slot = plaski(rysujNapis([], TUSZ, true), SLOT.a)
  const brak = plaski(rysujNapis([['brak', 112, 360], ['sterownika', 112, 490]], TUSZ), SLOT.a)
  const ster = new THREE.Group()
  siatka(new RoundedBoxGeometry(SLOT.a - 0.5, SLOT.a - 0.5, 1, 4, 0.45), mat, ster)
  const nS = plaski(rysujNapis([['sterownik', 128, 360], ['Zebry', 128, 500]], '#FFFFFF'), SLOT.a - 0.5)
  const nZ = plaski(rysujNapis([['ZT111', 200, 330]], '#FFFFFF'), SLOT.a - 0.5)
  const zpl = plaski(rysujNapis([['ZPL', 250, 570]], '#FFFFFF'), SLOT.a - 0.5)
  for (const n of [nS, nZ, zpl]) (n.position.z = 0.52), ster.add(n)
  const obcy = new THREE.Group()
  siatka(new THREE.CylinderGeometry(SLOT.a / 2 - 0.6, SLOT.a / 2 - 0.6, 1, 64).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#5B6873', roughness: 0.45, clearcoat: 0.2 }), obcy)
  const nO = plaski(rysujNapis([['inny', 122, 360], ['sterownik', 122, 490]], '#FFFFFF'), SLOT.a - 0.8)
  nO.position.z = 0.52
  obcy.add(nO)
  for (const g of [slot, brak, ster, obcy]) d.g.add(g)
  // ── dwie etykiety z ustawieniami, układane na torze wydruku
  const ustawienia = [
    rysujUstawienia('PRINTER CONFIGURATION', [['ZTC ZT111-203dpi ZPL', ''], ['+10.0', 'DARKNESS'], ['4.0 IPS', 'PRINT SPEED'], ['+000', 'TEAR OFF'], ['TEAR OFF', 'PRINT MODE'], ['GAP/NOTCH', 'MEDIA TYPE'], ['THERMAL-TRANS.', 'PRINT METHOD'], ['832', 'PRINT WIDTH']]),
    rysujUstawienia('NETWORK CONFIGURATION', [['ZTC ZT111-203dpi ZPL', ''], ['WIRED', 'PRIMARY NETWORK'], ['ALL', 'IP PROTOCOL'], ['0.0.0.0', 'IP ADDRESS'], ['0.0.0.0', 'SUBNET'], ['0.0.0.0', 'GATEWAY']]),
  ].map((m) => {
    const g = new THREE.PlaneGeometry(1, 1, 1, 40)
    const s = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: m, roughness: 0.75, side: THREE.DoubleSide }))
    s.frustumCulled = false
    s.receiveShadow = true
    d.g.add(s)
    return s
  })
  // ── dwa następne komputery (kopie tego samego monitora)
  const komp = [0, 1].map(() => {
    const g = d.op.monitor.clone()
    d.g.add(g)
    return g
  })
  const P: Czesci = { kostki, kulki, mat, matK, pola, wtykA: wtyk(), wtykO: wtyk(), hub, ogon, slot, brak, ster, sterZPL: zpl, obcy, ustawienia, komp }
  P.ster.userData = { nS, nZ }
  const czysc = () => {
    kostki.count = kulki.count = 0
    mat.color.set(NIEB)
    matK.color.set('#5B6873')
    for (const g of [kostki, kulki, P.wtykA, P.wtykO, hub, ogon.m, slot, brak, ster, obcy, ...pola, ...ustawienia, ...komp]) g.visible = false
    for (const g of [ster, obcy, hub]) g.scale.setScalar(1)
  }
  d.poZeruj.push(czysc)
  czysc()
  pamiec.set(d, P)
  return P
}
/** miejsce na klocek „sterownik” w oknie na ekranie */
const SLOT = { y: 20.1, a: 10.6 }

// ───────────────────────── ruch paczek ─────────────────────────

const MX = new THREE.Matrix4()
/** jedna paczka (kwadrat) albo kulka; wymiary w cm */
const paczka = (P: Czesci, p: THREE.Vector3, q: THREE.Quaternion, sx: number, sy = sx, sz = sx, kula = false) => {
  const m = kula ? P.kulki : P.kostki
  if (sx < 0.02) return
  m.setMatrixAt(m.count++, MX.compose(p, q, new THREE.Vector3(sx, sy, sz)))
  m.instanceMatrix.needsUpdate = true
  m.visible = true
}

/** kabel USB drukarki zakończony wtyczką typu A w miejscu kon; druk = o ile cm wtyczka wystaje z drukarki. Zwraca drogę liczoną od komputera. */
const kabel = (d: Drukarka, druk: number, kon: Koncowka) => {
  const P = czesci(d)
  P.wtykA.visible = true
  P.wtykA.position.copy(kon.p)
  P.wtykA.quaternion.copy(kon.q)
  const os = new THREE.Vector3(0, 0, 1).applyQuaternion(kon.q)
  const q = (l: number) => kon.p.clone().addScaledVector(os, l)
  const a = new THREE.Vector3(USB[0], USB[1], USB[2] - druk - 8)
  const b = q(8)
  const m = (x: number, y: number): V3 => a.clone().lerp(b, x).setY(y).toArray() as V3
  return droga(d.dod.usb(druk, [m(0.3, Math.min(4.4, b.y + 3)), m(0.66, Math.min(3.4, b.y + 1.4)), b.toArray() as V3, q(3.6).toArray() as V3]), true)
}
type Droga = { L: number; p: (l: number) => THREE.Vector3; q: (l: number) => THREE.Quaternion }
const droga = (c: THREE.CatmullRomCurve3, odKonca: boolean): Droga => {
  const L = c.getLength()
  const u = (l: number) => Math.max(0, Math.min(1, odKonca ? 1 - l / L : l / L))
  return {
    L,
    p: (l) => c.getPointAt(u(l)),
    q: (l) => {
      const z = c.getTangentAt(u(l))
      const x = new THREE.Vector3().crossVectors(GORA, z).normalize()
      return new THREE.Quaternion().setFromRotationMatrix(MX.makeBasis(x, new THREE.Vector3().crossVectors(z, x), z))
    },
  }
}
/** paczki jadące kablem: pierwsza wyjeżdża w chwili od, kolejne co dt; v = cm/s. Przy wtyczkach maleją (wchodzą do środka). */
type Strumien = { od: number; doo?: number; dt: number; v: number; kula?: boolean | ((i: number) => boolean); sk?: number; wstecz?: boolean }
const jada = (P: Czesci, D: Droga, t: number, s: Strumien) => {
  const { od, doo = 1e9, dt, v, kula = false, sk = S0, wstecz = false } = s
  const i0 = Math.max(0, Math.ceil((t - od - D.L / v) / dt))
  for (let i = i0; od + i * dt <= Math.min(t, doo); i++) {
    const l = wstecz ? D.L - v * (t - od - i * dt) : v * (t - od - i * dt)
    const r = sk * k(l, 0, 1.6) * (1 - k(l, D.L - 1.6, D.L))
    paczka(P, D.p(l), D.q(l), r, r, r, typeof kula === 'function' ? kula(i) : kula)
  }
}
/** i-te miejsce w stercie: warstwy coraz mniejsze ku górze */
const STERTA = [30, 16, 8, 4, 2]
const wStercie = (i: number, s: THREE.Vector3): THREE.Vector3 => {
  let w = 0
  let n = i % 60
  while (n >= STERTA[w]) n -= STERTA[w++]
  const r = 1.42 * Math.sqrt(n + 0.35)
  const a = n * 2.39996 + w * 0.8
  return new THREE.Vector3(s.x + r * Math.cos(a), S0 / 2 + 0.02 + w * S0 * 0.97, s.z + r * Math.sin(a))
}
/** paczka wypada w punkcie p (tau s temu), leci łukiem na stertę i podskakuje */
const wypada = (P: Czesci, p: THREE.Vector3, kier: THREE.Vector3, c: THREE.Vector3, i: number, tau: number, przes: THREE.Vector3 | null = null) => {
  if (tau < 0) return
  const T = 0.5
  const u = Math.min(1, tau / T)
  const q = p.clone().lerp(c, u)
  q.y = lerp(p.y, c.y, u * u) + 3.4 * u * (1 - u)
  q.addScaledVector(kier, 5 * u * (1 - u))
  if (tau > T) q.y += 1.1 * Math.abs(Math.sin(((tau - T) / 0.2) * Math.PI)) * Math.max(0, 1 - (tau - T) / 0.2)
  const r = 1 - k(tau, 0, T + 0.12, OUT)
  const e = new THREE.Euler(r * (4 + (i % 3)), 1.1 * Math.sin(i * 7.3), r * (3 - (i % 4) * 1.6))
  if (przes) q.add(przes)
  const s = S0 * k(tau, 0, 0.1)
  paczka(P, q, new THREE.Quaternion().setFromEuler(e), s)
}

/** kolejność odrywania pól etykiety z ekranu: od prawej, w kolumnie na przemian */
const KOLEJ = Array.from({ length: 50 }, (_, i) => {
  const c = i % ETY.nx
  const r = Math.floor(i / ETY.nx)
  return (ETY.nx - 1 - c) * ETY.ny + [2, 0, 3, 1, 4][r]
})
const LOT = 0.5 // lot pola z ekranu do gniazda
/** etykieta na ekranie: pole nr n odrywa się w chwili od + n·dt, odwraca się niebieską stroną i leci do gniazda */
const etykietaNaEkranie = (P: Czesci, t: number, od: number, dt: number, gniazdo = 0, kryc = 1) => {
  for (let i = 0; i < 50; i++) {
    const [c, r] = [i % ETY.nx, Math.floor(i / ETY.nx)]
    const u = (t - od - KOLEJ[i] * dt) / LOT
    if (u >= 1) continue
    const x = k(u, 0, 1, Easing.bezier(0.5, 0, 0.75, 0.6))
    const [x0, y0] = [(c - (ETY.nx - 1) / 2) * ETY.a, ETY.y + ((ETY.ny - 1) / 2 - r) * ETY.a]
    const a = lerp(ETY.a * kryc, S0, k(u, 0.25, 0.9)) * (1 - k(u, 0.9, 1))
    const gr = lerp(0.12, S0, k(u, 0.1, 0.8)) * (a / ETY.a) * (u > 0.5 ? ETY.a / S0 : 1)
    const p = wek(mon(lerp(x0, GN_X + 1.5, x), lerp(y0, GN_Y[gniazdo], k(u, 0, 0.9)), 1.05 + 5 * Math.sin(Math.PI * Math.min(1, x)) * (u > 0 ? 1 : 0)))
    const q = Q_MON.clone().multiply(new THREE.Quaternion().setFromAxisAngle(GORA, Math.PI * k(u, 0.02, 0.6, IO)))
    if (u > 0) paczka(P, p, q, a * 0.97, a * 0.97, Math.max(0.05, gr))
    const m = P.pola[i]
    m.visible = u < 0.5 && a > 0.05
    m.position.copy(p).add(new THREE.Vector3(0, 0, gr / 2 + 0.03).applyQuaternion(q))
    m.quaternion.copy(q)
    m.scale.set(a, a, 1)
  }
}
/** etykieta wysuwa się z drukarki ułożona z tych samych pól: wyjeżdżają niebieskie i odwracają się nadrukiem do góry */
const etykietaZPol = (P: Czesci, wyst: number, ug: number, dokoncz: number) => {
  const a = 1
  for (let i = 0; i < 50; i++) {
    const [c, r] = [i % ETY.nx, Math.floor(i / ETY.nx)]
    const s = wyst - 0.2 - (ETY.ny - 0.5 - r) * a
    if (s < 0.25) continue
    const [z, y] = tor(s, ug)
    const [z1, y1] = tor(s + 0.05, ug)
    const kat = Math.atan2(y1 - y, z1 - z)
    const x = Math.max(k(s - 0.16 * ((c * 3) % 5), 0.9, 2.3, IO), k(dokoncz, 0.06 * c, 0.06 * c + 0.4, IO))
    const n = new THREE.Vector3(0, Math.cos(kat), -Math.sin(kat))
    const p = new THREE.Vector3(ET_X + 0.2 + (c + 0.5) * a, y, z).addScaledVector(n, 0.07 + 0.45 * Math.sin(Math.PI * x))
    // przód pola: oś y w górę napisu, czyli w stronę drukarki
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 - kat, 0, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(GORA, Math.PI * (1 - x)))
    const we = k(s, 0.25, 0.6)
    if (x < 1) paczka(P, p, q, 0.97 * a * we, 0.97 * a * we, 0.08)
    const m = P.pola[i]
    m.visible = x > 0.5
    m.position.copy(p).add(new THREE.Vector3(0, 0, 0.05).applyQuaternion(q))
    m.quaternion.copy(q)
    m.scale.set(a, a, 1)
  }
}
/** nadruk z ustawieniami na etykiecie nr n (0 = pierwsza wychodzi) */
const ustawieniaNaTorze = (P: Czesci, n: number, wyst: number, ug: number) => {
  const m = P.ustawienia[n]
  const [s0, s1] = [wyst - (n + 1) * SKOK + 0.18, wyst - n * SKOK - 0.18]
  if (s1 < 0.1) return
  m.visible = true
  const pos = m.geometry.attributes.position as THREE.BufferAttribute
  const uv = m.geometry.attributes.uv as THREE.BufferAttribute
  for (let j = 0; j <= 40; j++) {
    const s = Math.max(-0.3, lerp(s0, s1, j / 40))
    const [z, y] = tor(s, ug)
    const [z1, y1] = tor(s + 0.05, ug)
    const l = Math.hypot(z1 - z, y1 - y)
    for (const i of [0, 1]) {
      pos.setXYZ(2 * j + i, ET_X + 0.22 + i * 9.96, y + (0.035 * (z1 - z)) / l, z - (0.035 * (y1 - y)) / l)
      uv.setXY(2 * j + i, i, 1 - (s - s0) / (s1 - s0))
    }
  }
  pos.needsUpdate = uv.needsUpdate = true
  m.geometry.computeVertexNormals()
}
/** klocek na ekranie w miejscu slotu, odsunięty o v (układ monitora) */
const naSlocie = (g: THREE.Object3D, v: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]) => {
  g.visible = true
  g.position.set(...mon(v[0], SLOT.y + v[1], 1.35 + v[2]))
  g.quaternion.copy(Q_MON).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)))
}

/** puste miejsce na sterownik: ramka i napis „brak sterownika” (krycie 0..1) */
const pusteMiejsce = (P: Czesci, ramka: number, napis: number) =>
  [P.slot, P.brak].forEach((m, i) => {
    const kr = i ? napis : ramka
    if (kr < 0.003) return
    naSlocie(m, [0, 0, -0.45])
    ;(m.material as THREE.MeshBasicMaterial).opacity = kr
  })
/** znak zapytania z dziewięciu paczek, [kolumna, wiersz] */
const PYTAJNIK: [number, number][] = [[2, 6], [2, 4], [3, 3], [4, 2], [4, 1], [3, 0], [2, 0], [1, 0], [0, 1]]

/** dioda DATA w rytmie przyjeżdżających paczek */
const RYTM = 0.25
const dataMiga = (t: number) => ((t / RYTM) % 1) < 0.55
const DIODY = (data: boolean): St[] => ['g', null, data ? 'g' : null, null, null]

/** światło dla ujęć całego stanowiska */
const szeroko = (c: Kadr) => ({ ...cien(c), cienR: 74, cienCel: [-18, 10, -38] as V3, klucz: LEWE })
/** światło dla ujęć przy monitorze */
const przyMonitorze = (c: Kadr) => ({ ...cien(c), cienR: 44, cienCel: [-24, 12, -66] as V3, klucz: [-6, 46, 44] as V3 })

const SZUKA: StanPC = { tyt: 'Drukarki', w: [['Zebra ZT111', 'niewidoczna']], znak: 'zle' }
const OKNO_ET: StanPC = { tyt: 'Etykieta do druku', w: [] }

const komputer = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED } = H
  const s2 = S(2)

  // ═════ 1. Etykieta z ekranu rozpada się na paczki, paczki wypadają przed drukarką ═════
  const AL = T(1, 'drukarki') + 0.02
  const V = 62
  const DT1 = 0.046
  const OD1 = -0.5
  const LUZ1 = 1.7 // wtyczka nie jest dociśnięta
  const PADA = new THREE.Vector3(USB[0] - 0.2, USB[1], USB[2] - 0.5)
  const STERTA1 = new THREE.Vector3(-17.5, 0, -30)
  const k1: Kl[] = [
    { t: 0, az: AZ_E + 14, el: 5, d: 46, cel: mon(2, 22.6), fov: 28 },
    { t: 0.42, az: AZ_E + 16, el: 7, d: 44, cel: mon(17, 19.6), fov: 28 },
    { t: 0.86, az: -58, el: 12, d: 52, cel: [-13, 9.4, -37], fov: 28 },
    { t: AL, az: -62, el: 12, d: 62, cel: [-12, 9.6, -30], fov: 28 },
    { t: AL + 0.4, az: -51, el: 8, d: 170, cel: [-13, 30, -37], fov: 28 },
    { t: s2 - 0.1, az: -46, el: 8, d: 167, cel: [-12, 30, -36], fov: 28 },
    { t: T(2, 'samą'), az: -22, el: 8, d: 118, cel: [-3, 16.5, -2], fov: 28 },
    { t: T(2, 'przytrzymaj'), az: -5, el: 6, d: 20, cel: [-8.4, 23.9, 20.6], fov: 28 },
  ]
  const w1 = haslo({ tx: 'NIE WIDZI', ref: lot(AL + 0.8, k1, { dryf: 0 }), szer: 0.8, gora: 41, gl: 40, maxH: 24 })
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k1)
    const P = czesci(d)
    // „sama drukarka”: komputer z kablem i stertą odjeżdża
    const x = k(t, s2 - 0.04, s2 + 0.86, IN)
    if (x < 1) {
      const prz = new THREE.Vector3(-70 * x, 0, -120 * x)
      panel(d, DIODY(false))
      d.op.pokazMonitor([MON[0] + prz.x, 0, MON[2] + prz.z], OB, t < 1.95 ? OKNO_ET : SZUKA)
      const kon = wGniezdzie()
      kon.p.add(prz)
      const D = kabel(d, LUZ1 + Math.min(60, 70 * k(t, s2 - 0.04, s2 + 0.6, IN)), kon)
      if (t < s2 + 0.05) {
        if (t < 2.6) etykietaNaEkranie(P, t, OD1, DT1)
        jada(P, D, t, { od: OD1 + LOT, doo: OD1 + LOT + 49.5 * DT1, dt: DT1, v: V })
      }
      for (let i = 0; i < 50; i++) wypada(P, PADA, new THREE.Vector3(-0.5, 0, -0.85), wStercie(i, STERTA1), i, t - (OD1 + LOT + i * DT1 + D.L / V), prz)
    } else panel(d, DIODY(false))
    w1(d, c, oknoSlowa(t, AL + 0.36, s2 - 0.08), '#FFFFFF', { dy: -0.9 * (1 - k(t, AL + 0.36, AL + 0.64, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno(t < 0.62 ? przyMonitorze(c) : szeroko(c)) } } })
  B.ujecie({ od: AL, krag: { p: [USB[0], USB[1], USB[2] - 2], dl: 0.36 }, poza: (d, t) => { const c = p1(d, t); czesci(d).mat.color.set('#FFFFFF'); return { kadr: c, ust: zalane(CZERW, szeroko(c)) } } })
  B.dz('nasun', 0.16, 0.5)
  B.dz('wysun', 0.5, 0.5)
  B.dz('szum', 0.86, 0.5)
  B.dz('uderzenie', AL + 0.3, 1)
  for (const x of [1.2, 1.62, 2.04, 2.46]) B.dz('klik', x, 0.28)

  // ═════ 2. Sama drukarka: FEED + CANCEL, etykieta z ustawieniami ═════
  const HOLD = T(2, 'wysuwu')
  const PUSC = HOLD + 2
  const DR = T(2, 'drukarka')
  const SPR_ = T(2, 'jest') - 0.02
  const s3 = S(3)
  const DR1 = PUSC + 0.1
  const k2: Kl[] = [
    ...k1.slice(5),
    { t: PUSC - 0.1, az: 3, el: 5, d: 18.6, cel: [-7.6, 23.7, 20.6], fov: 28 },
    { t: T(2, 'etykieta') + 0.3, az: 16, el: 27, d: 40, cel: [1.2, 12.4, 23], fov: 28 },
    { t: DR - 0.16, az: 6, el: 34, d: 28, cel: [1.8, 9.6, 25.4], fov: 28 },
    { t: SPR_, az: -6, el: 5, d: 108, cel: [0, 23.4, 0], fov: 28 },
    { t: s3 - 0.1, az: -14, el: 5, d: 104, cel: [0, 23.4, 0], fov: 28 },
    { t: s3 + 0.5, az: -88, el: 9, d: 62, cel: [-8, 12, -14], fov: 28 },
  ]
  const w2 = haslo({ tx: 'SPRAWNA', ref: lot((SPR_ + s3) / 2, k2, { dryf: 0 }), szer: 0.78 })
  const p2 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k2)
    const P = czesci(d)
    panel(d, DIODY(false))
    const tr = trzymaj(t, HOLD, PUSC)
    d.wcisnij(1, tr)
    d.wcisnij(2, tr)
    const p = wysun(t, DR1, DR - 0.24, 2 * SKOK)
    d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'puste', ugiecie: 0.62 })
    for (const n of [0, 1]) ustawieniaNaTorze(P, n, -0.2 + p, 0.62)
    w2(d, c, oknoSlowa(t, SPR_, s3 - 0.06), '#FFFFFF', { dy: -0.9 * (1 - k(t, SPR_, SPR_ + 0.28, OUT)) })
    return c
  }
  B.ujecie({ od: s2 - 0.06, krag: { p: [0, 14, 10], dl: 0.4 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno(szeroko(c)) } } })
  B.ujecie({ od: T(2, 'przytrzymaj'), poza: (d, t) => { const c = p2(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: DR - 0.02, krag: { p: LED(0), dl: 0.38 }, poza: (d, t) => { const c = p2(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } } })
  B.napis('FEED + CANCEL, 2 sekundy', HOLD - 0.3, PUSC)
  B.R.push({ i: 1, od: HOLD, doo: PUSC }, { i: 2, od: HOLD, doo: PUSC })
  B.napis('etykieta z ustawieniami', T(2, 'ustawieniami') - 0.3, DR - 0.14, { y: 930 })
  B.dz('szum', s2 + 0.4, 0.5)
  B.dz('guziki', HOLD, 1)
  B.dz('druk', DR1, 0.45, { dl: DR - 0.34 - DR1 })
  B.dz('lampka', DR, 0.9)
  B.dz('uderzenie', SPR_ + 0.04, 0.9)

  // ═════ 3. Kabel USB z obu stron, prosto do komputera ═════
  const obu = T(3, 'obu')
  const WT1 = T(3, 'be')
  const WT2 = T(3, 'stron') + 0.12
  const pros = T(3, 'prosto')
  const WT3 = T(3, 'komputera') + 0.2
  const bez = T(3, 'bez')
  const ODP = T(3, 'rozgałęziacza') + 0.5
  const s4 = S(4)
  const GN: V3 = mon(GN_X, GN_Y[0])
  const k3: Kl[] = [
    { t: s3 - 0.14, az: -70, el: 10, d: 74, cel: [-8, 12, -12], fov: 28 },
    { t: s3 + 0.42, az: -112, el: 11, d: 36, cel: [-9.4, 10.6, -22], fov: 28 },
    { t: WT1 + 0.04, az: -122, el: 9, d: 22, cel: [-9.6, 10.2, -23], fov: 28 },
    { t: obu + 0.06, az: -84, el: 13, d: 34, cel: [-10.6, 7.4, -40], fov: 28 },
    { t: WT2, az: -28, el: 14, d: 50, cel: mon(GN_X + 8, 9.2, 2), fov: 28 },
    { t: pros, az: -24, el: 17, d: 62, cel: mon(GN_X + 11, 7, 6), fov: 28 },
    { t: bez, az: -28, el: 17, d: 63, cel: mon(GN_X + 10, 6.6, 6), fov: 28 },
    { t: ODP - 0.1, az: -30, el: 16, d: 62, cel: mon(GN_X + 10, 6.6, 6), fov: 28 },
    { t: s4 + 0.06, az: AZ_E + 2, el: 3, d: 66, cel: mon(0, 23.4), fov: 28 },
  ]
  const kHub: Koncowka = { p: HUB0.clone().addScaledVector(E, 4.5), q: Q_PLASKO }
  B.ujecie({
    od: s3 - 0.1,
    krag: { p: [-12, 12, -18], dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k3)
      const P = czesci(d)
      panel(d, DIODY(t > WT3 + 0.8 && dataMiga(t)))
      d.op.pokazMonitor(MON, OB, t < WT3 + 0.1 ? SZUKA : { tyt: 'Urządzenia', w: [] })
      // drukarka: wtyczka wchodzi do końca
      const druk = 4.2 * (1 - k(t, WT1 - 0.34, WT1, IN))
      // kabel drukarki najpierw w rozgałęziaczu, potem prosto w komputerze
      const prze = k(t, T(3, 'go') - 0.02, WT3 - 0.18, IO)
      const dobij = k(t, WT3 - 0.16, WT3, IN)
      const D = kabel(d, druk, prze <= 0 ? kHub : miedzy(kHub, wGniezdzie(4.4 * (1 - dobij)), prze, 4.5))
      // rozgałęziacz z własnym krótkim kablem
      const ot = k(t, T(3, 'go') - 0.1, WT3 - 0.5, IO) // jego wtyczka schodzi z gniazda i kładzie się obok
      const wy = k(t, ODP - 0.04, ODP + 0.5, IN)
      const prz = F.clone().multiplyScalar(26 * wy + 12 * ot).add(new THREE.Vector3(8 * wy, -0.0, 16 * wy))
      if (wy < 1) {
        P.hub.visible = true
        P.hub.position.copy(HUB0).add(prz)
        P.hub.quaternion.copy(Q_GN).multiply(new THREE.Quaternion().setFromAxisAngle(GORA, -0.5 * ot - 1.4 * wy))
        const os = new THREE.Vector3(0, 0, 1).applyQuaternion(P.hub.quaternion)
        const podl: Koncowka = { p: P.hub.position.clone().addScaledVector(os, -13).setY(0.9), q: Q_PLASKO.clone() }
        const kon = miedzy(wGniezdzie(3.4 * (1 - k(t, WT2 - 0.3, WT2, IN))), podl, ot, 1.5)
        P.wtykO.visible = true
        P.wtykO.position.copy(kon.p)
        P.wtykO.quaternion.copy(kon.q)
        const oz = new THREE.Vector3(0, 0, 1).applyQuaternion(kon.q)
        const h = (l: number) => P.hub.position.clone().addScaledVector(os, -l)
        const q = (l: number) => kon.p.clone().addScaledVector(oz, l)
        const sr = q(8).lerp(h(8), 0.5)
        const ogon = droga(P.ogon.ustaw([q(3.6), q(6), sr.setY(Math.max(0.7, sr.y - 1)), h(6.4), h(4.3)].map((x) => x.toArray() as V3)), false)
        // paczki dochodzą do rozgałęziacza i tam się gubią
        if (t > WT2 && t < T(3, 'go')) jada(P, ogon, t, { od: WT2 + 0.06, dt: 0.07, v: 46, sk: 1.5 })
      }
      for (let i = 0; i < 7; i++) {
        const c0 = HUB0.clone().add(new THREE.Vector3(0, 0, 0)).addScaledVector(F, 4.4 + 12 * ot + (i % 2) * 2.3).addScaledVector(E, -3 + i * 1.5).setY(S0 / 2)
        const u = k(t, ODP - 0.04, ODP + 0.44, IN)
        if (u < 1) wypada(P, HUB0.clone().add(new THREE.Vector3(0, 1, 0)), F, c0, i, t - (WT2 + 0.36 + i * 0.07), F.clone().multiplyScalar(60 * u))
      }
      jada(P, D, t, { od: WT3 + 0.04, doo: ODP + 0.1, dt: 0.085, v: 52 })
      const blisko = t < obu + 0.06
      return { kadr: c, ust: jasno(blisko ? { klucz: [-30, 40, -30], cienR: 22, cienCel: [-9, 8, -26] } : przyMonitorze(c)) }
    },
  })
  B.podpis('kabel USB', () => [USB[0], USB[1], USB[2] - 2.4], T(3, 'u') - 0.1, obu - 0.16, -330, -240)
  B.napis('wciśnięty z obu stron', obu - 0.02, pros - 0.16, { x: 1540 })
  B.napis('prosto do komputera', pros - 0.02, bez - 0.14, { x: 1540 })
  B.podpis('bez rozgałęziacza', () => HUB0.clone().addScaledVector(F, 12).add(new THREE.Vector3(0, 1, 0)).toArray() as V3, bez - 0.04, ODP - 0.14, -560, 40)
  B.dz('szum', s3, 0.4)
  B.dz('wtyczka', WT1, 1)
  B.dz('wysun', obu + 0.1, 0.4)
  B.dz('wtyczka', WT2, 1)
  B.dz('oderwij', T(3, 'go') + 0.1, 0.35)
  B.dz('wtyczka', WT3, 1)
  B.dz('powietrze', ODP + 0.06, 0.7)

  // ═════ 4. Nieznane urządzenie: brakuje klocka „sterownik” ═════
  const nie4 = T(4, 'nieznane')
  const bra = T(4, 'brakuje')
  const zai = T(4, 'zainstaluj')
  const LAD = T(4, 'sterownik') + 0.06
  const pod4 = T(4, 'podłącz')
  const raz = T(4, 'raz')
  const s5 = S(5)
  const PYT = s4 + 0.14 // pierwsza paczka wpada na ekran
  const IK = mon(-17.05, 29.6, 0.9)
  const k4: Kl[] = [
    { t: s4 - 0.1, az: AZ_E + 2, el: 3, d: 66, cel: mon(0, 23.4), fov: 28 },
    { t: bra, az: AZ_E - 5, el: 4, d: 58, cel: mon(0, 23.2), fov: 28 },
    { t: LAD, az: AZ_E + 6, el: 4, d: 60, cel: mon(1.5, 23.2), fov: 28 },
    { t: LAD + 0.5, az: AZ_E + 9, el: 5, d: 61, cel: mon(3, 23), fov: 28 },
    { t: pod4 + 0.3, az: AZ_E + 26, el: 8, d: 62, cel: mon(13, 20.4), fov: 28 },
    { t: raz, az: AZ_E + 24, el: 7, d: 58, cel: mon(13, 20.8), fov: 28 },
    { t: s5 + 0.1, az: AZ_E + 10, el: 5, d: 60, cel: mon(3, 22.8), fov: 28 },
  ]
  const p4 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k4)
    const P = czesci(d)
    panel(d, DIODY(false))
    const jest = t >= raz + 0.04
    const st = 0.02 * drga(t, LAD, 7, 8)
    d.op.pokazMonitor([MON[0], 0, MON[2]], OB, { tyt: 'Urządzenia', w: t < nie4 - 0.1 ? [] : [[jest ? 'Zebra ZT111' : 'Nieznane urządzenie']], znak: jest ? 'ok' : 'zle' })
    d.op.monitor.rotation.x = -st
    const D = kabel(d, 0, wGniezdzie(5 * k(t, pod4 + 0.02, pod4 + 0.34, OUT) * (1 - k(t, raz - 0.3, raz, IN))))
    // drukarka się przedstawia: z jej paczek układa się znak zapytania, na „brakuje” spada
    PYTAJNIK.forEach(([x, y], i) => {
      const a = PYT + i * 0.075
      const u = k(t, a, a + 0.42, Easing.bezier(0.3, 0, 0.3, 1))
      const sp = Math.max(0, t - bra + 0.16 - 0.03 * ((i * 4) % 9))
      if (t < a || sp > 0.6) return
      const cel = [(x - 2) * 1.8, SLOT.y + 0.5 + (3 - y) * 1.8 - 55 * sp * sp]
      const ob = new THREE.Quaternion().setFromEuler(new THREE.Euler(3 * sp, Math.PI * (1 - u), 4 * sp * (i % 2 ? 1 : -1)))
      paczka(P, wek(mon(lerp(GN_X + 1.5, cel[0], u), lerp(GN_Y[0], cel[1], u), 1.9 + 6 * Math.sin(Math.PI * u) + 9 * sp)), Q_MON.clone().multiply(ob), 1.66 * k(t, a, a + 0.1))
    })
    const pelny = 1 - k(t, LAD - 0.04, LAD + 0.02)
    pusteMiejsce(P, k(t, bra, bra + 0.2) * pelny, k(t, bra + 0.2, bra + 0.36) * pelny)
    if (t > zai - 0.1) {
      const u = k(t, zai - 0.1, LAD, Easing.bezier(0.3, 0, 0.75, 0.75))
      naSlocie(P.ster, [46 * (1 - u), 9 * Math.sin(Math.PI * u), 16 * (1 - u) + 5 * Math.sin(Math.PI * u)], [0, -2 * Math.PI * (1 - u), 0.5 * (1 - u)])
      P.ster.userData.nS.visible = true
      P.ster.userData.nZ.visible = P.sterZPL.visible = false
    }
    if (t > raz) jada(P, D, t, { od: raz + 0.05, dt: 0.1, v: 52 })
    else if (t < bra) jada(P, D, t, { od: PYT - D.L / 52, doo: PYT - D.L / 52 + 0.6, dt: 0.075, v: 52, wstecz: true })
    return c
  }
  B.ujecie({ od: s4, poza: (d, t) => { const c = p4(d, t); return { kadr: c, ust: jasno(przyMonitorze(c)) } } })
  B.ujecie({ od: nie4 - 0.04, krag: { p: IK, dl: 0.4 }, poza: (d, t) => { const c = p4(d, t); return { kadr: c, ust: zalane(ZOLTE, przyMonitorze(c)) } } })
  B.ujecie({ od: raz + 0.02, krag: { p: GN, dl: 0.4 }, poza: (d, t) => { const c = p4(d, t); return { kadr: c, ust: jasno(przyMonitorze(c)) } } })
  B.napis('podłącz jeszcze raz', pod4 + 0.12, raz + 0.16, { x: 1630, rozm: 52 })
  for (let i = 0; i < 4; i++) B.dz('klik', PYT + 0.36 + i * 0.16, 0.25)
  B.dz('lampka', nie4, 0.9)
  B.dz('marszcz', bra + 0.06, 0.35)
  B.dz('szum', zai + 0.1, 0.4)
  B.dz('uderzenie', LAD, 0.9)
  B.dz('oderwij', pod4 + 0.12, 0.4)
  B.dz('wtyczka', raz, 1)
  B.dz('lampka', raz + 0.1, 0.8)

  // ═════ 5. DATA nie miga: dane wychodzą złym portem ═════
  const wys5 = T(5, 'wyślij')
  const dat5 = T(5, 'danych')
  const nie5 = T(5, 'nie')
  const dan = T(5, 'dane')
  const spr5 = T(5, 'sprawdź')
  const dob = T(5, 'dobry')
  const POR = T(5, 'port')
  const s6 = S(6)
  const OD5 = wys5 - 0.04
  const DT5 = 0.05
  const PUSTE = wek(mon(GN_X + 0.4, GN_Y[1]))
  const STERTA5 = wek(mon(GN_X + 9, 0, 5))
  const k5: Kl[] = [
    { t: s5 - 0.1, az: AZ_E + 10, el: 5, d: 60, cel: mon(2, 22.8), fov: 28 },
    { t: wys5 + 0.3, az: AZ_E + 16, el: 6, d: 58, cel: mon(6, 22), fov: 28 },
    { t: T(5, 'patrz') - 0.04, az: -40, el: 11, d: 128, cel: [-18, 18, -28], fov: 28 },
    { t: dat5 - 0.02, az: -14, el: 6, d: 15, cel: [-8.5, 25, 20.5], fov: 27 },
    { t: dan - 0.06, az: 4, el: 4, d: 12.6, cel: [-8.4, 25, 20.5], fov: 27 },
    { t: dan + 0.62, az: -42, el: 9, d: 92, cel: mon(20, 16, 6), fov: 28 },
    { t: spr5, az: -25, el: 8, d: 66, cel: mon(14, 18.4, 2), fov: 28 },
    { t: T(5, 'sterowniku') + 0.1, az: -28, el: 7, d: 64, cel: mon(10, 20.4, 0), fov: 28 },
    { t: POR + 0.1, az: -30, el: 7, d: 63, cel: mon(10, 20.4, 0), fov: 28 },
    { t: s6 + 0.1, az: -34, el: 9, d: 56, cel: mon(18, 18, 2), fov: 28 },
  ]
  const p5 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k5)
    const P = czesci(d)
    panel(d, DIODY(false))
    const D = kabel(d, 0, wGniezdzie())
    const okno: StanPC = t < dan ? OKNO_ET : { tyt: 'Ustawienia sterownika', w: [['Drukarka', 'Zebra ZT111'], ['Port', t < POR ? 'LPT1' : 'USB001']], traf: t > T(5, 'w') - 0.06 ? 1 : undefined }
    d.op.pokazMonitor(MON, OB, okno)
    if (t < dan) etykietaNaEkranie(P, t, OD5, DT5, 1)
    // strumień trwa także wtedy, gdy kamera patrzy na diodę; po zmianie portu leci kablem
    for (let i = 0; i < 60; i++) {
      const od = i < 36 ? OD5 + LOT + i * DT5 : dan + 0.1 + (i - 36) * 0.12
      if (od < POR - 0.1) wypada(P, PUSTE, E, wStercie(i, STERTA5), i, t - od)
    }
    jada(P, D, t, { od: POR + 0.06, dt: 0.085, v: 52 })
    return c
  }
  B.ujecie({ od: s5, poza: (d, t) => { const c = p5(d, t); return { kadr: c, ust: jasno(t < wys5 + 0.5 ? przyMonitorze(c) : t < T(5, 'diodę') ? szeroko(c) : cien(c)) } } })
  B.ujecie({
    od: nie5 + 0.02,
    krag: { p: LED(2), dl: 0.36 },
    poza: (d, t) => {
      const c = p5(d, t)
      czesci(d).mat.color.set('#FFFFFF')
      return { kadr: c, ust: zalane(CZERW, t < dan + 0.2 ? cien(c) : przyMonitorze(c)) }
    },
  })
  B.ujecie({ od: POR, krag: { p: mon(14, 25.3, 1), dl: 0.4 }, poza: (d, t) => { const c = p5(d, t); return { kadr: c, ust: jasno(przyMonitorze(c)) } } })
  B.podpis('DATA', LED(2), dat5 - 0.06, nie5 + 0.06, 250, -230)
  B.podpis('DATA nie miga', LED(2), nie5 + 0.24, dan - 0.12, 330, -230)
  B.napis('dane nie docierają', dan + 0.42, spr5 + 0.5, { x: 1590, rozm: 52 })
  B.napis('dobry port', Math.max(dob - 0.02, POR + 0.02), s6 - 0.2, { x: 1640, rozm: 52 })
  B.dz('dotyk', wys5, 0.9)
  B.dz('nasun', wys5 + 0.4, 0.5)
  B.dz('szum', T(5, 'patrz') + 0.1, 0.5)
  B.dz('lampka', nie5 + 0.04, 0.8)
  B.dz('szum', dan + 0.3, 0.4)
  for (const x of [0.62, 0.86, 1.1, 1.34, 1.7, 2.06, 2.42]) B.dz('klik', dan + x, 0.24)
  B.dz('dotyk', POR, 1)
  B.dz('lampka', POR + 0.06, 0.6)

  // ═════ 6. DATA miga, a nic nie wychodzi: sterownik o złym kształcie ═════
  const mig = T(6, 'miga')
  const nic = T(6, 'nic')
  const ste = T(6, 'sterownik')
  const pas = T(6, 'pasuje')
  const wyb = T(6, 'wybierz')
  const zt = T(6, 'zt')
  const LAD6 = T(6, 'jedenaście')
  const ZPL = T(6, 'pe')
  const s7 = S(7)
  const k6: Kl[] = [
    { t: s6 - 0.14, az: -30, el: 7, d: 11, cel: [-8.6, 25.2, 20.5], fov: 27 },
    { t: mig + 0.32, az: -8, el: 5, d: 14, cel: [-8.2, 24.9, 20.5], fov: 27 },
    { t: nic + 0.3, az: 8, el: 10, d: 52, cel: [-1.6, 17.6, 20], fov: 28 },
    { t: ste, az: 14, el: 11, d: 48, cel: [-1.2, 17.4, 20], fov: 28 },
  ]
  B.ujecie({
    od: s6 - 0.12,
    krag: { p: GN, dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k6)
      panel(d, DIODY(dataMiga(t)))
      d.etykiety({ wystaje: -0.2, druk: 'puste' })
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.podpis('DATA miga', LED(2), T(6, 'danych') - 0.02, mig + 0.3, 300, -230)
  B.podpis('nic nie wychodzi', [2.4, 12.2, 19.4], nic + 0.12, ste - 0.16, 330, 250)
  B.dz('szum', s6, 0.4)
  for (let i = 0; i < 4; i++) B.dz('lampka', s6 + 0.26 + i * 2 * RYTM, 0.4)
  const k6b: Kl[] = [
    { t: ste - 0.1, az: AZ_E + 24, el: 8, d: 82, cel: mon(17, 18.6), fov: 28 },
    { t: pas + 0.2, az: AZ_E + 17, el: 7, d: 74, cel: mon(13, 19.4), fov: 28 },
    { t: wyb + 0.1, az: AZ_E + 8, el: 4, d: 64, cel: mon(4, 22.4), fov: 28 },
    { t: ZPL, az: AZ_E - 2, el: 4, d: 57, cel: mon(1.5, 23), fov: 28 },
    { t: s7 - 0.06, az: AZ_E + 20, el: 7, d: 64, cel: mon(14, 19.6), fov: 28 },
  ]
  const p6 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k6b)
    const P = czesci(d)
    panel(d, DIODY(dataMiga(t)))
    const D = kabel(d, 0, wGniezdzie())
    const nz = t < wyb + 0.1 ? 'inny model' : t < zt ? '' : t < ZPL ? 'ZDesigner ZT111' : 'ZDesigner ZT111 (ZPL)'
    d.op.pokazMonitor(MON, OB, { tyt: 'Ustawienia sterownika', w: [['Sterownik', nz]], traf: 0 })
    // okrągły klocek chwieje się w kwadratowym miejscu, na „wybierz” wypada
    const wyp = k(t, wyb - 0.02, wyb + 0.5, IN)
    pusteMiejsce(P, 1 - k(t, LAD6 - 0.04, LAD6 + 0.02), 0)
    if (wyp < 1) naSlocie(P.obcy, [-14 * wyp, -34 * wyp, 14 * wyp], [0.5 * wyp, 0, 0.32 * drga(t, pas, 2.6, 2.4) + 1.6 * wyp])
    if (t > zt - 0.1) {
      const u = k(t, zt - 0.1, LAD6, Easing.bezier(0.3, 0, 0.75, 0.75))
      naSlocie(P.ster, [46 * (1 - u), 9 * Math.sin(Math.PI * u), 16 * (1 - u) + 5 * Math.sin(Math.PI * u)], [0, -2 * Math.PI * (1 - u), 0.5 * (1 - u)])
      P.ster.scale.setScalar(1 + 0.07 * drga(t, ZPL, 4, 9))
      P.ster.userData.nS.visible = false
      P.ster.userData.nZ.visible = true
      P.sterZPL.visible = t > ZPL
    }
    // zły sterownik wysyła dane w innym kształcie
    jada(P, D, t, { od: ste - 2, doo: wyb, dt: 0.11, v: 46, kula: true })
    jada(P, D, t, { od: ZPL + 0.06, dt: 0.085, v: 58 })
    return c
  }
  B.ujecie({ od: ste - 0.06, krag: { p: LED(2), dl: 0.4 }, poza: (d, t) => { const c = p6(d, t); return { kadr: c, ust: zalane(ZOLTE, przyMonitorze(c)) } } })
  B.ujecie({ od: ZPL + 0.02, krag: { p: mon(0, SLOT.y, 1.5), dl: 0.4 }, poza: (d, t) => { const c = p6(d, t); return { kadr: c, ust: jasno(przyMonitorze(c)) } } })
  B.podpis('nie pasuje', mon(4.2, SLOT.y + 1, 2), T(6, 'nie', 2) - 0.04, wyb - 0.1, 250, 120, { tlo: CZERW, kol: '#FFFFFF' })
  B.dz('lampka', ste, 0.7)
  B.dz('marszcz', pas + 0.1, 0.4)
  B.dz('wysun', wyb + 0.12, 0.6)
  B.dz('szum', zt + 0.1, 0.4)
  B.dz('uderzenie', LAD6, 0.9)
  B.dz('klik', ZPL, 1)

  // ═════ 7. Z paczek składa się etykieta ═════
  const ET = T(7, 'etykieta')
  const got = T(7, 'gotowe')
  const s8 = S(8)
  const nie8 = T(8, 'nie')
  const KON7 = nie8 - 0.06
  const ZI = got - 0.4
  const k7: Kl[] = [
    { t: s7 - 0.1, az: 26, el: 24, d: 27, cel: [1.8, 12.2, 21.6], fov: 28 },
    { t: ET + 0.36, az: 16, el: 31, d: 28, cel: [1.8, 11.2, 23], fov: 28 },
    { t: ZI, az: 9, el: 24, d: 40, cel: [0.8, 13, 21], fov: 28 },
    { t: got - 0.04, az: 2, el: 5, d: 108, cel: [0, 23.2, 0], fov: 28 },
    { t: KON7, az: -5, el: 5, d: 105, cel: [0, 23.2, 0], fov: 28 },
    { t: KON7 + 0.4, az: -10, el: 5, d: 104, cel: [0, 23.2, 0], fov: 28 },
  ]
  const w7 = haslo({ tx: 'GOTOWE', ref: lot(got + 0.4, k7, { dryf: 0 }), szer: 0.76 })
  const p7 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k7)
    const P = czesci(d)
    panel(d, DIODY(t < ZI + 0.2 && dataMiga(t)))
    const w = -0.2 + wysun(t, ET - 0.26, ZI + 0.06, SKOK)
    d.etykiety({ posuw: w + 0.2, wystaje: w, druk: 'puste', ugiecie: 0.8 })
    etykietaZPol(P, w, 0.8, k(t, ZI - 0.22, ZI + 0.24, (v) => v))
    w7(d, c, oknoSlowa(t, got, KON7 - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, got, got + 0.26, OUT)) })
    return c
  }
  B.ujecie({ od: s7 - 0.08, krag: { p: GN, dl: 0.38 }, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: ZI, krag: { p: LED(2), dl: 0.38 }, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } } })
  B.dz('szum', s7, 0.4)
  B.dz('druk', ET - 0.26, 0.45, { dl: ZI + 0.04 - ET + 0.26 })
  B.dz('lampka', ZI, 0.9)
  B.dz('uderzenie', got + 0.04, 1)

  // ═════ 8. Z żadnym komputerem: paczki wypadają przy każdym; gniazdo, płyta główna ═════
  const zad = T(8, 'żadnym')
  const kom = T(8, 'komputerem')
  const gni = T(8, 'gniazdo')
  const zgl = T(8, 'zgłoś')
  const Z1 = zad + 0.02 // drugi komputer na miejscu
  const Z2 = kom + 0.16 // trzeci
  const STERTA8 = new THREE.Vector3(-17.5, 0, -31)
  const ODJ = gni + 1.1 // kamera odjeżdża od gniazda
  const PLYTA: V3 = [-12.05, 14.6, 1.5] // bok zamkniętej obudowy
  const k8: Kl[] = [
    { t: KON7 - 0.06, az: -50, el: 9, d: 160, cel: [-12, 20, -36], fov: 28 },
    { t: Z2 + 0.1, az: -56, el: 11, d: 150, cel: [-15, 18, -37], fov: 28 },
    { t: gni + 0.06, az: -108, el: 11, d: 34, cel: [-10.4, 9.4, -25], fov: 28 },
    { t: ODJ - 0.06, az: -101, el: 10, d: 29.5, cel: [-10.4, 9.6, -24], fov: 28 },
    { t: ODJ + 0.46, az: -72, el: 8, d: 80, cel: [-10, 15, -3], fov: 28 },
    { t: zgl + 0.1, az: -63, el: 8, d: 74, cel: [-10, 15, -2], fov: 28 },
  ]
  B.ujecie({
    od: KON7,
    krag: { p: LED(2), dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k8)
      const P = czesci(d)
      P.mat.color.set('#FFFFFF')
      panel(d, DIODY(false))
      // komputery zmieniają się na tym samym miejscu: stary odjeżdża w lewo, nowy wjeżdża zza niego
      const zm1 = k(t, Z1 - 0.34, Z1, IOQ)
      const zm2 = k(t, Z2 - 0.34, Z2, IOQ)
      const G = [d.op.monitor, ...P.komp]
      d.op.pokazMonitor(MON, OB, SZUKA)
      const x = [zm1, lerp(zm1 - 1, zm2, zm2 > 0 ? 1 : 0), zm2 - 1] // −1 = czeka z tyłu, 0 = na miejscu, 1 = odjechał
      G.forEach((g, i) => {
        g.visible = Math.abs(x[i]) < 1
        const s = [1, 0.8, 1.1][i] * (x[i] < 0 ? clamp01((1 + x[i]) / 0.3) : 1) // czekający z tyłu rośnie, nie wskakuje
        g.scale.setScalar(s)
        g.rotation.set(0, OB, 0)
        // bok z gniazdem zostaje w jednym miejscu także dla mniejszego i większego monitora
        g.position.set(...mon(GN_X * (1 - s), 0, 0))
        g.position.addScaledVector(E, x[i] > 0 ? -120 * x[i] : 0).addScaledVector(F, x[i] < 0 ? 110 * x[i] : 0)
      })
      const ruch = Math.max(Math.sin(Math.PI * zm1), Math.sin(Math.PI * zm2))
      const ska = [1, 0.8, 1.1][zm2 > 0.5 ? 2 : zm1 > 0.5 ? 1 : 0]
      const kon = wGniezdzie(6 * ruch)
      kon.p.y *= ska
      const D = kabel(d, 0, kon)
      jada(P, D, t, { od: KON7 - 1.4, dt: 0.07, v: 60 })
      // przy gnieździe drukarki paczki odbijają się i spadają
      const przy = new THREE.Vector3(USB[0] - 0.9, USB[1] + 0.4, USB[2] - 1.4)
      for (let i = 0; i < 54; i++) wypada(P, przy, new THREE.Vector3(-1, 0.2, -0.4), wStercie(i, STERTA8), i, t - (KON7 - 0.55 + i * 0.075))
      return { kadr: c, ust: zalane(CZERW, t < gni - 0.2 ? szeroko(c) : { klucz: [-40, 36, -8], cienR: 34, cienCel: [-12, 8, -14] }) }
    },
  })
  B.napis('z żadnym komputerem', zad - 0.04, gni - 0.2, { x: 1370 })
  B.podpis('gniazdo USB', [USB[0], USB[1], USB[2] - 0.2], gni - 0.1, ODJ - 0.04, 320, -250)
  const pl0 = ODJ + 0.24
  const pl1 = zgl - 0.14
  B.podpis('płyta główna', PLYTA, pl0, pl1, 330, -300)
  // obok podpisu liniowy znak układu scalonego (samej płyty film nie pokazuje)
  B.N.push({
    od: pl0,
    doo: pl1 + 0.16,
    el: (t, c) => {
      const [x, y] = naEkran(c, PLYTA)
      return <Uklad x={x + 330 + 272} y={y - 300} we={k(t, pl0 + 0.1, pl0 + 0.36, SPR)} kr={1 - k(t, pl1, pl1 + 0.14, IN)} />
    },
  })
  B.dz('lampka', KON7 + 0.04, 0.9)
  B.dz('wysun', Z1 - 0.16, 0.5)
  B.dz('wtyczka', Z1 + 0.02, 0.7)
  B.dz('wysun', Z2 - 0.16, 0.5)
  B.dz('wtyczka', Z2 + 0.02, 0.7)
  B.dz('szum', gni - 0.1, 0.5)
  for (const x of [0.16, 0.4, 0.62]) B.dz('klik', gni + x, 0.26)
  B.dz('szum', ODJ + 0.1, 0.45)
  B.dz('klik', pl0 + 0.04, 0.5)
  const q = { zgl, ad: T(8, 'serwis'), li: T(8, 'link') }
  scenaKoncowa(B, { ...q, p: PLYTA })
  return q
}

const Uklad: React.FC<{ x: number; y: number; we: number; kr: number }> = ({ x, y, we, kr }) => (
  <svg width={92} height={92} viewBox="0 0 92 92" style={{ position: 'absolute', left: x - 46, top: y - 46, opacity: kr * Math.min(1, we * 3), transform: `scale(${we})` }}>
    <rect width={92} height={92} rx={18} fill="#FFFFFF" />
    <g fill="none" stroke={TUSZ} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
      <rect x={27} y={27} width={38} height={38} rx={5} />
      {[36, 46, 56].map((a) => (
        <path key={a} d={`M${a} 27V16M${a} 65V76M27 ${a}H16M65 ${a}H76`} />
      ))}
    </g>
    <circle cx={37} cy={37} r={3.2} fill={TUSZ} />
  </svg>
)

export const Zt111KomputerNieWidziDrukarki = utworzFilm('ZT111', komputer)
