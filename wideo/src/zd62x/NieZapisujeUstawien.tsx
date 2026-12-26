import React from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { Wstega, rysujTasme } from '../zt610/model'
import { CZERW, SPR, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { SKOK, SZER, type DrukarkaFilm } from './film'
import { Kursor, Obwod } from './kableNakladki'
import { DRUK, PLIK, monitorOkien, warstwa, type Ekran } from './okna'
import type { Poza } from './Zasoby'
import { ZIEL, ZOLTE, haslo, kl, miesz, nazwaNaStart, oknoSlowa, scenaKoncowa, stan, swiatlo, trzymaj, utworzFilm, zalane, type Budowa, type Koniec } from './Zestaw'

// Drukarka gubi ustawienia po wyłączeniu (ZD620d/t, ZD621d/t).
// Motyw: pamięć drukarki to tablica z trzema suwakami na sprężynach. Każde wyłączenie ściąga je z powrotem do starych wartości,
// polecenie zapisu zatrzaskuje przy nich zapadki. Sterownik zasłania dwa suwaki własnymi, ustawienia fabryczne ściągają wszystkie
// do białych znaczników, a na końcu sprężyny szarpią i zapadki trzymają.
// Instrukcja ZD621/ZD620: „Issue: Settings are Lost or Ignored”, „^JUS can be sent to the printer to save all current persistent settings”.

const F = 'InterHC, Inter, Arial, sans-serif'
const POM = '#F08A00' // suwak ustawiony przez użytkownika (kolor uchwytów Zebry)
const SUW = '#7B8791' // suwak ze starą wartością
const NIEB = '#2A6FB0' // wartości sterownika

// ───────────────────────── tablica z suwakami ─────────────────────────

type Suwak = { naz: string; stara: number; fab: number; moja: number; dol: boolean; w: (u: number) => string }
const SUWAKI: Suwak[] = [
  { naz: 'zaczernienie', stara: 0.05, fab: 0.377, moja: 0.9, dol: true, w: (u) => String(Math.round(5 + ((u - 0.05) / 0.85) * 13)) },
  { naz: 'prędkość', stara: 0.95, fab: 0.383, moja: 0.1, dol: false, w: (u) => (3 + ((u - 0.1) / 0.85) * 3).toFixed(1) },
  { naz: 'odrywanie', stara: 0.05, fab: 0.581, moja: 0.9, dol: true, w: (u) => { const v = Math.round(-20 + ((u - 0.05) / 0.85) * 32); return v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0' } },
]
const PW = 17.4
const PH = 14
const PG = 1.1
const KX = [-5.5, 0, 5.5]
const Y0 = 3.7
const Y1 = 10.3
const SX = -0.65 // suwak względem środka kolumny
const yS = (u: number) => lerp(Y0, Y1, u)
const PPX = 90

const TX = new Map<string, THREE.Texture>()
const napisana = (kl: string, w: number, h: number, rys: (c: CanvasRenderingContext2D) => void) => {
  let t = TX.get(kl)
  if (!t) {
    const q = plotno(w, h)
    rys(q.getContext('2d')!)
    TX.set(kl, (t = tekstura(q)))
  }
  return t
}
const prost = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, kol: string) => { c.fillStyle = kol; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill() }
/** czoło tablicy; wersja = numer oprogramowania w nagłówku (po wgraniu pliku) */
const czolo = (wersja: string) =>
  napisana(`czolo|${wersja}`, PW * PPX, PH * PPX, (c) => {
    const s = PPX
    c.fillStyle = '#F7F9FA'
    c.fillRect(0, 0, PW * s, PH * s)
    c.textBaseline = 'middle'
    c.font = `800 ${0.92 * s}px ${F}`
    c.fillStyle = TUSZ
    c.fillText('pamięć drukarki', 0.9 * s, 1.18 * s)
    if (wersja) {
      c.font = `700 ${0.68 * s}px ${F}`
      const w = c.measureText(wersja).width
      prost(c, PW * s - 0.8 * s - w - 0.7 * s, 0.62 * s, w + 0.7 * s, 1.14 * s, 0.3 * s, NIEB)
      c.fillStyle = '#FFFFFF'
      c.fillText(wersja, PW * s - 0.8 * s - w - 0.35 * s, 1.22 * s)
    }
    SUWAKI.forEach((q, i) => {
      const x = (PW / 2 + KX[i]) * s
      const y = (v: number) => (PH - v) * s
      // szczelina
      prost(c, x + (SX - 0.62) * s, y(Y1 + 1.35), 1.24 * s, (Y1 - Y0 + 2.7) * s, 0.62 * s, '#C3CCD2')
      prost(c, x + (SX - 0.5) * s, y(Y1 + 1.23), 1.0 * s, (Y1 - Y0 + 2.46) * s, 0.5 * s, '#2C343B')
      // podziałka z lewej
      c.fillStyle = '#9AA7B0'
      for (let j = 0; j <= 10; j++) c.fillRect(x + (SX - 1.95) * s, y(yS(j / 10)) - 2.5, (j % 5 ? 0.42 : 0.72) * s, 5)
      // gniazdo zapadki
      prost(c, x + 0.98 * s, y(yS(q.moja) + 0.62), 1.66 * s, 1.24 * s, 0.2 * s, '#D3DADF')
      c.font = `650 ${0.84 * s}px ${F}`
      c.fillStyle = TUSZ
      c.textAlign = 'center'
      c.fillText(q.naz, x, y(1.15))
      c.textAlign = 'left'
    })
  })
const liczba = (tx: string, kol = '#FFFFFF') =>
  napisana(`l|${tx}|${kol}`, 320, 190, (c) => {
    c.font = `800 132px ${F}`
    c.fillStyle = kol
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(tx, 160, 101)
  })

const mat = (kol: string, r = 0.45, cc = 0.25) => new THREE.MeshPhysicalMaterial({ color: kol, roughness: r, clearcoat: cc, clearcoatRoughness: 0.4 })
const siatka = (g: THREE.BufferGeometry, m: THREE.Material, rodz: THREE.Object3D, cien = true) => {
  const s = new THREE.Mesh(g, m)
  s.castShadow = cien
  s.receiveShadow = true
  rodz.add(s)
  return s
}
const plakat = (w: number, h: number, rodz: THREE.Object3D) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false }))
  rodz.add(m)
  return m
}
/** dziewięć zwojów na wysokość 5 cm, dalej rozciągane skalą */
const zwoje = () => new THREE.CatmullRomCurve3(Array.from({ length: 129 }, (_, i) => new THREE.Vector3(0.38 * Math.cos((i / 14.2) * 2 * Math.PI), (5 * i) / 128, 0.38 * Math.sin((i / 14.2) * 2 * Math.PI))))
type Czesc = { g: THREE.Group; kor: THREE.MeshPhysicalMaterial; tx: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; spr: THREE.Mesh; zap: THREE.Mesh; zapM: THREE.MeshPhysicalMaterial; fab: THREE.Mesh }
export type UstawTablice = {
  poz: V3
  obrY?: number
  sk?: number
  /** położenie suwaków 0..1 */
  u: number[]
  /** zapadki 0 (otwarte) .. 1 (trzymają) */
  z?: number[]
  /** znaczniki ustawień fabrycznych: powiększenie 0..1 */
  fab?: number
  /** nowe oprogramowanie: jaka część tablicy od góry jest już nowa, 0..1 */
  nowe?: number
  /** drgnięcie suwaka (cm) */
  dr?: number[]
}
class Tablica {
  g = new THREE.Group()
  private c: Czesc[] = []
  private nowa: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  private rama: THREE.Mesh
  constructor() {
    siatka(new RoundedBoxGeometry(PW + 0.5, PH + 0.5, PG, 4, 0.45), mat('#DDE3E7', 0.55, 0.1), this.g).position.set(0, PH / 2 + 0.25, -PG / 2)
    const cz = plakat(PW, PH, this.g)
    cz.material.map = czolo('')
    cz.position.set(0, PH / 2 + 0.25, 0.012)
    this.nowa = plakat(PW, 1, this.g)
    this.nowa.material.map = czolo('V93.21.39Z').clone()
    this.nowa.position.z = 0.02
    this.rama = siatka(new RoundedBoxGeometry(PW + 1.2, 0.5, 2.6, 3, 0.2), mat(NIEB, 0.35, 0.5), this.g)
    const stal = mat('#C9D1D7', 0.28, 0.4)
    stal.metalness = 0.65
    SUWAKI.forEach((q, i) => {
      const kor = mat(POM, 0.4, 0.35)
      const g = new THREE.Group()
      siatka(new RoundedBoxGeometry(3.05, 1.85, 1.15, 4, 0.34), kor, g).position.z = 0.75
      const tx = plakat(2.7, 1.6, g)
      tx.position.z = 1.335
      const spr = siatka(new THREE.TubeGeometry(zwoje(), 220, 0.085, 7), stal, this.g)
      spr.position.set(KX[i] + SX, 0, 0.4)
      const zapM = mat('#8E99A2', 0.4, 0.3)
      const zap = siatka(new RoundedBoxGeometry(1.5, 0.82, 0.8, 3, 0.18), zapM, this.g)
      const tr = new THREE.Shape([new THREE.Vector2(0, 0.42), new THREE.Vector2(0.72, 0), new THREE.Vector2(0, -0.42)])
      const fab = siatka(new THREE.ExtrudeGeometry(tr, { depth: 0.22, bevelEnabled: false }), mat('#FFFFFF', 0.5, 0.1), this.g)
      ;(fab.material as THREE.MeshPhysicalMaterial).color.set(TUSZ)
      fab.position.set(KX[i] + SX - 2.62, yS(q.fab) + 0.25, 0.02)
      this.g.add(g)
      this.c.push({ g, kor, tx, spr, zap, zapM, fab })
    })
  }
  ustaw(o: UstawTablice) {
    const { poz, obrY = 0, sk = 1, u, z = [0, 0, 0], fab = 0, nowe = 0, dr = [0, 0, 0] } = o
    this.g.visible = true
    this.g.position.set(...poz)
    this.g.rotation.y = obrY
    this.g.scale.setScalar(sk)
    this.c.forEach((q, i) => {
      const S = SUWAKI[i]
      const y = yS(u[i]) + dr[i] + 0.25
      q.g.position.set(KX[i] + SX, y, 0)
      const ile = Math.max(0, Math.min(1, Math.abs(u[i] - S.stara) / Math.abs(S.moja - S.stara)))
      q.kor.color.set(miesz(SUW, POM, k(ile, 0.05, 0.75, (v) => v)))
      q.tx.material.map = liczba(S.w(u[i]))
      // sprężyna od końca szczeliny do krawędzi suwaka
      const [a, b] = S.dol ? [Y0 - 1.1 + 0.25, y - 0.8] : [y + 0.8, Y1 + 1.1 + 0.25]
      q.spr.position.y = a
      q.spr.scale.y = Math.max(0.12, b - a) / 5
      q.zap.position.set(KX[i] + lerp(2.22, 1.2, z[i]), yS(S.moja) + 0.25, 0.42 + 0.25 * z[i])
      q.zapM.color.set(miesz('#8E99A2', ZIEL, z[i]))
      q.fab.scale.setScalar(1 + 0.75 * fab)
    })
    const n = Math.min(1, nowe)
    this.nowa.visible = n > 0.001
    if (n > 0.001) {
      const m = this.nowa.material.map!
      this.nowa.scale.y = PH * n
      this.nowa.position.y = PH + 0.25 - (PH * n) / 2
      m.repeat.y = n
      m.offset.y = 1 - n
    }
    this.rama.visible = nowe > 0.001 && nowe < 0.999
    this.rama.position.set(0, PH + 0.25 - PH * n, 0.7)
  }
  /** punkt tablicy w świecie: x od środka, y od dołu */
  p(x: number, y: number, z = 0.1): V3 {
    this.g.updateMatrixWorld()
    return this.g.localToWorld(new THREE.Vector3(x, y, z)).toArray() as V3
  }
}
const TABL = new WeakMap<DrukarkaFilm, Tablica>()
const tablica = (d: DrukarkaFilm) => {
  let t = TABL.get(d)
  if (!t) {
    const n = new Tablica()
    TABL.set(d, (t = n))
    d.g.add(n.g)
    n.g.visible = false
    d.poZeruj.push(() => (n.g.visible = false))
  }
  return t
}
/** ten sam punkt bez obiektu 3D, dla kamery i nakładek */
const naTablicy = (poz: V3, x: number, y: number, z = 0.1): V3 => [poz[0] + x, poz[1] + y + 0.25, poz[2] + z]

// ───────────────────────── karta programu: kolejne polecenia ─────────────────────────

const CW = 13.6
const CH = 12.6
const WY = (i: number) => 9.05 - i * 2.32 // środek wiersza od dołu karty
const POLEC = ['zaczernienie 18', 'prędkość 3.0', 'odrywanie +12']
const kartaT = (n: number, brak: boolean) =>
  napisana(`karta|${n}|${brak}`, CW * PPX, CH * PPX, (c) => {
    const s = PPX
    c.fillStyle = '#F7F9FA'
    c.fillRect(0, 0, CW * s, CH * s)
    prost(c, 0, 0, CW * s, 2 * s, 0, '#2C343B')
    c.textBaseline = 'middle'
    c.font = `800 ${0.92 * s}px ${F}`
    c.fillStyle = '#FFFFFF'
    c.fillText('program', 0.9 * s, 1.03 * s)
    for (const i of [0, 1, 2]) prost(c, (CW - 1.1 - i * 0.85) * s, 0.8 * s, 0.44 * s, 0.44 * s, 0.22 * s, '#7B8791')
    POLEC.forEach((tx, i) => {
      const y = (CH - WY(i)) * s
      prost(c, 0.7 * s, y - 0.95 * s, (CW - 1.4) * s, 1.9 * s, 0.32 * s, i < n ? POM : '#E3E9ED')
      c.font = `700 ${0.96 * s}px ${F}`
      c.fillStyle = i < n ? '#FFFFFF' : TUSZ
      c.fillText(tx, 1.35 * s, y + 0.03 * s)
    })
    const y = (CH - WY(3)) * s
    c.strokeStyle = brak ? '#D6271F' : '#A9B5BD'
    c.lineWidth = (brak ? 0.14 : 0.08) * s
    c.setLineDash([0.5 * s, 0.34 * s])
    c.beginPath()
    c.roundRect(0.78 * s, y - 0.87 * s, (CW - 1.56) * s, 1.74 * s, 0.28 * s)
    c.stroke()
    c.setLineDash([])
  })
type Karta = { g: THREE.Group; cz: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; zap: THREE.Group }
const KARTY = new WeakMap<DrukarkaFilm, Karta>()
const karta = (d: DrukarkaFilm, poz: V3, n: number, brak: boolean, zapis: number) => {
  let q = KARTY.get(d)
  if (!q) {
    const g = new THREE.Group()
    siatka(new RoundedBoxGeometry(CW + 0.5, CH + 0.5, PG, 4, 0.45), mat('#DDE3E7', 0.55, 0.1), g).position.set(0, CH / 2 + 0.25, -PG / 2)
    const cz = plakat(CW, CH, g)
    cz.position.set(0, CH / 2 + 0.25, 0.012)
    const zap = new THREE.Group()
    siatka(new RoundedBoxGeometry(CW - 1.4, 1.9, 0.5, 4, 0.24), mat(ZIEL, 0.45, 0.2), zap)
    const tx = plakat(CW - 1.4, 1.9, zap)
    tx.position.z = 0.262
    tx.material.map = napisana('zapis', (CW - 1.4) * PPX, 1.9 * PPX, (c) => {
      c.fillStyle = '#FFFFFF'
      c.textBaseline = 'middle'
      c.font = `700 ${0.96 * PPX}px ${F}`
      c.fillText('zapis', 0.65 * PPX, 0.98 * PPX)
      c.textAlign = 'right'
      c.font = `700 ${0.96 * PPX}px "Courier New", Menlo, monospace`
      c.fillText('^JUS', (CW - 2.05) * PPX, 1.02 * PPX)
    })
    g.add(zap)
    d.g.add(g)
    q = { g, cz, zap }
    KARTY.set(d, q)
    d.poZeruj.push(() => (g.visible = false))
  }
  q.g.visible = true
  q.g.position.set(...poz)
  q.cz.material.map = kartaT(n, brak)
  q.zap.visible = zapis > 0.001
  q.zap.position.set(lerp(19, 0, zapis), WY(3) + 0.25, lerp(2.6, 0.28, k(zapis, 0.7, 1)))
}

/** suwaki sterownika: niebieskie płytki przed suwakami drukarki */
type Plytka = { g: THREE.Group; m: THREE.MeshPhysicalMaterial; tx: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> }
const PLYTKI = new WeakMap<DrukarkaFilm, Plytka[]>()
const plytki = (d: DrukarkaFilm) => {
  let P = PLYTKI.get(d)
  if (!P) {
    P = [0, 1].map(() => {
      const g = new THREE.Group()
      const m = mat(NIEB, 0.4, 0.35)
      siatka(new RoundedBoxGeometry(3.3, 2.1, 0.7, 4, 0.34), m, g)
      const tx = plakat(2.7, 1.6, g)
      tx.position.z = 0.36
      g.visible = false
      d.g.add(g)
      return { g, m, tx }
    })
    PLYTKI.set(d, P)
    const Q = P
    d.poZeruj.push(() => Q.forEach((p) => (p.g.visible = false)))
  }
  return P
}

// ───────────────────────── etykieta z ustawieniami ─────────────────────────

type Rap = 'moja' | 'stara'
const WAR: Record<Rap, string[]> = { moja: ['+18.0', '3.0 IPS', '+012'], stara: ['+5.0', '6.0 IPS', '-020'] }
const LX = 150
/** środek wiersza i (cm od góry etykiety) */
const wiersz = (i: number) => 1.98 + i * 0.92
const etykieta = (r: Rap | 'blady') =>
  napisana(`e|${r}`, Math.round(SZER * LX), Math.round(SKOK * LX), (c) => {
    const [W, H] = [Math.round(SZER * LX), Math.round(SKOK * LX)]
    const s = LX
    rysujTasme(c, 'puste', true, SZER)
    if (r === 'blady') {
      const q = plotno(W, H)
      rysujTasme(q.getContext('2d')!, 'druk', true, SZER)
      c.globalAlpha = 0.34
      c.drawImage(q, 0, 0)
      c.globalAlpha = 1
      return
    }
    c.fillStyle = '#15171A'
    c.textBaseline = 'middle'
    const f = (g: number, h: number) => `${g} ${h * s}px "Courier New", Menlo, monospace`
    c.textAlign = 'center'
    c.font = f(700, 0.56)
    c.fillText('PRINTER CONFIGURATION', W / 2, 0.86 * s, W - s)
    c.fillRect(0.55 * s, 1.28 * s, W - 1.1 * s, 0.05 * s)
    c.textAlign = 'left'
    ;[...WAR[r], 'GAP/NOTCH'].forEach((a, i) => {
      c.font = f(700, 0.66)
      c.fillText(a, 0.6 * s, wiersz(i) * s)
      c.font = f(600, 0.58)
      c.fillText(['DARKNESS', 'PRINT SPEED', 'TEAR OFF', 'MEDIA TYPE'][i], 5.1 * s, wiersz(i) * s)
    })
  })
const ETYK = new WeakMap<DrukarkaFilm, Map<string, Wstega>>()
/** nr odróżnia kopie: ta sama etykieta może wychodzić z drukarki i stać obok */
const wst = (d: DrukarkaFilm, r: Rap | 'blady', nr: string) => {
  let M = ETYK.get(d)
  if (!M) ETYK.set(d, (M = new Map()))
  let w = M.get(`${r}|${nr}`)
  if (!w) {
    const g = etykieta(r).clone()
    g.wrapS = g.wrapT = THREE.RepeatWrapping
    g.needsUpdate = true
    const sp = napisana('spod', Math.round(SZER * 100), Math.round(SKOK * 100), (c) => rysujTasme(c, 'puste', false, SZER)).clone()
    sp.wrapS = sp.wrapT = THREE.RepeatWrapping
    sp.needsUpdate = true
    const n = new Wstega(() => [g, sp], nr === 'tas' ? 260 : 60, 8)
    n.g.visible = false
    d.g.add(n.g)
    d.poZeruj.push(() => (n.g.visible = false))
    M.set(`${r}|${nr}`, (w = n))
  }
  return w
}
const pasek = (d: DrukarkaFilm, r: Rap, posuw: number, wystaje: number) => {
  d.etykiety({ posuw, wystaje, druk: 'puste' })
  if (posuw < 0.01) return
  d.wydruk.g.visible = false
  const T = d.tor
  wst(d, r, 'tas').ustaw(T.druk, Math.max(T.druk, wystaje), T.p, -SZER / 2, posuw, 'puste', SZER)
}
/** etykieta stojąca przodem do kamery; q < 1 = w drodze z wylotu (odcinek taśmy od posuw − SKOK) */
const stojaca = (d: DrukarkaFilm, r: Rap | 'blady', nr: string, [x, Y, z]: V3, q = 1, posuw = SKOK) => {
  const T = d.tor
  wst(d, r, nr).ustaw(0, SKOK, (u) => {
    const c: [number, number] = [z, Y + SKOK / 2 - u]
    if (q >= 1) return c
    const a = T.p(posuw - SKOK + u)
    return [lerp(a[0], c[0], q), lerp(a[1], c[1], q)]
  }, x * q - SZER / 2, SKOK, 'puste', SZER)
}

// ───────────────────────── nakładki ─────────────────────────

const PELNE: React.CSSProperties = { position: 'absolute', left: 0, top: 0 }
/** znak = albo ≠ w punkcie p */
const Znak: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; p: V3; rozne: boolean; r?: number }> = ({ t, od, doo, kadr, p, rozne, r = 34 }) => {
  const [x, y] = naEkran(kadr, p)
  const u = k(t, od, od + 0.22, SPR) * (1 - k(t, doo - 0.12, doo, IN))
  if (u <= 0.01) return null
  return (
    <svg width={1920} height={1080} style={PELNE}>
      <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${u.toFixed(3)})`} stroke={rozne ? '#FFFFFF' : TUSZ} strokeWidth={13} strokeLinecap="round">
        {rozne && <circle r={r * 1.62} fill={CZERW} stroke="none" />}
        <path d={`M${-r} ${-0.38 * r}H${r}M${-r} ${0.38 * r}H${r}${rozne ? `M${0.5 * r} ${-0.95 * r}L${-0.5 * r} ${0.95 * r}` : ''}`} />
      </g>
    </svg>
  )
}
/** dwie sekundy przytrzymania na takim samym suwaku jak w pamięci drukarki */
const Czas: React.FC<{ t: number; od: number; a: number; b: number; doo: number; sek: number; x?: number; y?: number }> = ({ t, od, a, b, doo, sek, x = 960, y = 946 }) => {
  const we = k(t, od, od + 0.3, OUT)
  const wy = k(t, doo - 0.2, doo, IN)
  const L = 760
  const v = Math.max(0, Math.min(1, (t - a) / (b - a)))
  const X = -L / 2 + L * v
  return (
    <svg width={1920} height={1080} style={PELNE}>
      <g transform={`translate(${x} ${(y + 240 * (1 - we) + 240 * wy).toFixed(1)})`} fontFamily={F} textAnchor="middle">
        <rect x={-L / 2 - 120} y={-78} width={L + 240} height={156} rx={34} fill="#F7F9FA" />
        <rect x={-L / 2 - 34} y={-20} width={L + 68} height={40} rx={20} fill="#2C343B" />
        {Array.from({ length: sek + 1 }, (_, i) => <rect key={i} x={-L / 2 + (L * i) / sek - 3} y={30} width={6} height={22} fill="#9AA7B0" />)}
        <rect x={X - 92} y={-52} width={184} height={104} rx={24} fill={POM} />
        <text x={X} y={22} fontSize={62} fontWeight={800} fill="#FFFFFF">{`${(v * sek).toFixed(1).replace('.', ',')} s`}</text>
      </g>
    </svg>
  )
}
/** płyta główna: umowny schemat na obrysie drukarki, w poprzek biegnie pęknięcie */
const Plyta: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; p: V3 }> = ({ t, od, doo, kadr, p }) => {
  const [x, y] = naEkran(kadr, p)
  const u = k(t, od, od + 0.3, SPR) * (1 - k(t, doo - 0.12, doo, IN))
  if (u <= 0.01) return null
  const pe = k(t, od + 0.42, od + 0.8, IO)
  const sc = 'M-196 -70H-96M-196 -40H-120V10H-96M-196 40H-150V88H-40M196 -88H96V-40H70M196 -56H130V0H70M196 60H70M0 -128V-74M30 -128V-100H60V-74M-20 74V128M30 74V128'
  return (
    <svg width={1920} height={1080} style={PELNE}>
      <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(1.12 * u).toFixed(3)})`}>
        <rect x={-226} y={-150} width={452} height={300} rx={26} fill="#FFFFFF" />
        <rect x={-210} y={-134} width={420} height={268} rx={16} fill="#1D5B43" />
        <path d={sc} fill="none" stroke="#7FB59B" strokeWidth={7} strokeLinejoin="round" />
        <rect x={-88} y={-66} width={150} height={132} rx={10} fill="#1A2127" />
        <rect x={-196} y={-124} width={70} height={36} rx={6} fill="#C9D1D7" />
        <rect x={104} y={86} width={88} height={36} rx={6} fill="#C9D1D7" />
        {[[-190, -128], [190, -128], [-190, 128], [190, 128]].map(([a, b]) => <circle key={`${a}${b}`} cx={a * 0.985} cy={b * 0.92} r={7} fill="#E9EEF0" />)}
        <path d="M96 -134L58 -72L86 -30L28 6L52 48L-10 84L6 134" fill="none" stroke="#FFFFFF" strokeWidth={22} strokeLinejoin="round" pathLength={1} strokeDasharray={`${pe} 1.2`} opacity={pe > 0 ? 1 : 0} />
        <path d="M96 -134L58 -72L86 -30L28 6L52 48L-10 84L6 134" fill="none" stroke={CZERW} strokeWidth={11} strokeLinejoin="round" pathLength={1} strokeDasharray={`${pe} 1.2`} opacity={pe > 0 ? 1 : 0} />
      </g>
    </svg>
  )
}

// ───────────────────────── film ─────────────────────────

/** suwak puszczony w chwili a: sprężyna ściąga go z u0 do starej wartości, na końcu odbija */
const sciagniety = (t: number, a: number, u0: number, u1: number) => {
  const D = 0.2
  if (t <= a) return u0
  const x = Math.min(1, (t - a) / D)
  if (x < 1) return lerp(u0, u1, x * x)
  return u1 + (u0 - u1) * 0.16 * Math.abs(Math.sin(((t - a - D) * Math.PI) / 0.17)) * Math.exp(-(t - a - D) * 9)
}

const nieZapisuje = (B: Budowa): Koniec => {
  const { T, H } = B
  const { K, YG } = H
  const S = (n: number) => B.S(n)
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  const KOD = H.z620 ? 'zd620' : 'zd621'
  const BX = H.X + 10.5
  const TAB: V3 = [BX, 0, 3]
  const DM = H.t ? 1.06 : 1
  const nt = (x: number, y: number) => naTablicy(TAB, x, y)
  const SRT = (BX + 8.95 - H.X) / 2 // środek drukarki z tablicą
  const LEDS = H.LEDY.status

  // ───── chwile ─────
  const wyl = T(1, 'wyłączeniu')
  const nz = nazwaNaStart(B, wyl - 0.1)
  const NAS = [nz.N + 0.62, nz.N + 0.86, nz.N + 1.1] // suwaki idą na wartości użytkownika
  const OFF1 = wyl
  const N2 = s2 + 0.06
  const ON1 = N2 + 0.1
  const RES = [0, 1, 2].map((i) => T(2, 'zobacz') + 0.1 + i * 0.2)
  const HOLD = T(2, 'wysuwu') + 0.1
  const REL = HOLD + 2
  const DR1: [number, number] = [REL + 0.12, s3 + 1.16]
  const OFF2 = T(3, 'wyłącz')
  const ON2 = T(3, 'włącz') + 0.02
  const DR2: [number, number] = [T(3, 'wydrukuj') + 0.1, T(3, 'drugą') + 0.42]
  const N3p = T(3, 'porównaj') - 0.06
  const ROZ = T(4, 'różnią')
  const N4b = T(4, 'program') - 0.12
  const pz = T(4, 'zmienił') - 0.16
  const PRO1 = [pz, pz + 0.3, pz + 0.6]
  const niez = T(4, 'zapisał')
  const PRO2 = [0, 1, 2].map((i) => T(4, 'końcu') - 0.06 + i * 0.14)
  const ZAP = T(4, 'polecenie')
  const ZAT = T(4, 'zapisu')
  const N5 = s5 + 0.02
  const inny = T(5, 'wydruk')
  const N5b = T(5, 'sterownik') - 0.34
  const POLA = [T(5, 'zaczernienie') - 0.04, T(5, 'prędkość') - 0.04]
  const ZM = [T(5, 'zmień') + 0.32, T(5, 'właśnie') + 0.36]
  const ZOL = T(6, 'znikają')
  const N6b = T(6, 'przywróć') - 0.1
  const fabr = T(6, 'fabryczne')
  const OFF3 = T(6, 'wyłącz')
  const HOLD3 = T(6, 'pauzy') - 0.1
  const ON3 = T(6, 'włącz') + 0.1
  const STA = ON3 + 0.56 // zostaje sama dioda STATUS
  const N7 = T(7, 'możesz') - 0.06
  const FAB = [0, 1, 2].map((i) => N7 + 0.14 + i * 0.05)
  const N7b = T(7, 'oprogramowanie') - 0.02
  const SEND = T(7, 'drukarki') + 0.2
  const WGR: [number, number] = [SEND + 0.12, T(7, 'raz') + 0.16]
  const N7c = T(7, 'program') - 0.1
  const N8 = s8 + 0.04
  const OD8 = [0, 1, 2].map((i) => T(8, 'ustaw') + 0.04 + i * 0.22)
  const ZAT8 = T(8, 'nowa') + 0.14
  const OFF4 = T(8, 'wyłącz') + 0.12
  const SZA = [OFF4 + 0.2, OFF4 + 0.48, OFF4 + 0.76] // sprężyny szarpią, zapadki trzymają
  const ON4 = T(8, 'włącz') + 0.1
  const MOC = T(8, 'ustawienia') + 0.16
  const got = T(8, 'gotowe')
  const CZE = T(9, 'znikają') + 0.02
  const ply = T(9, 'płyta')
  const zgl = T(9, 'zgłoś')

  // ───── zasilanie ─────
  const PRZ: [number, number][] = [[OFF1, ON1], [OFF2, ON2], [ZOL, N6b + 0.1], [OFF3, ON3], [OFF4, ON4], [CZE, zgl]]
  const prad = (t: number) => PRZ.reduce((m, [a, b]) => Math.min(m, 1 - k(t, a, a + 0.12, (v) => v) + k(t, b, b + 0.4, (v) => v)), 1)

  // ───── suwaki ─────
  type Ruch = { t: number; co: 'moja' | 'fab' | 'stara'; dl?: number }
  const RU: Ruch[][] = [0, 1, 2].map((i) => [
    { t: NAS[i], co: 'moja' },
    { t: OFF1 + 0.1 + i * 0.13, co: 'stara' },
    { t: RES[i], co: 'moja' },
    { t: OFF2 + 0.1 + i * 0.13, co: 'stara' },
    { t: PRO1[i], co: 'moja' },
    { t: niez + 0.04 + i * 0.1, co: 'stara' },
    { t: PRO2[i], co: 'moja' },
    { t: ZOL + 0.16 + i * 0.13, co: 'stara' },
    { t: FAB[i], co: 'fab', dl: 0.4 },
    { t: OD8[i], co: 'moja', dl: 0.3 },
    { t: CZE + 0.16 + i * 0.13, co: 'stara' },
  ])
  const pol = (i: number, t: number): number => {
    const q = SUWAKI[i]
    let u = q.stara
    for (const r of RU[i]) {
      if (t < r.t) break
      u = r.co === 'stara' ? sciagniety(t, r.t, u, q.stara) : lerp(u, q[r.co], k(t, r.t, r.t + (r.dl ?? 0.34), SPR))
    }
    return u
  }
  const zapadka = (i: number, t: number) => {
    const z = (a: number) => k(t, a + i * 0.08, a + 0.1 + i * 0.08, IN)
    const p = (a: number) => 1 - k(t, a + i * 0.13, a + 0.09 + i * 0.13, OUT)
    return Math.max(z(ZAT) * p(ZOL + 0.08), z(ZAT8) * p(CZE + 0.08))
  }
  const szarp = (i: number, t: number) => (SUWAKI[i].dol ? -1 : 1) * SZA.reduce((m, a) => m + 0.34 * Math.abs(drga(t, a + i * 0.02, 5, 13)), 0)
  const tabl = (d: DrukarkaFilm, t: number, o: Partial<UstawTablice> = {}) =>
    tablica(d).ustaw({ poz: TAB, u: [0, 1, 2].map((i) => pol(i, t)), z: [0, 1, 2].map((i) => zapadka(i, t)), dr: [0, 1, 2].map((i) => szarp(i, t)), fab: k(t, fabr - 0.5, fabr - 0.2, SPR) * (1 - k(t, FAB[2] + 0.2, FAB[2] + 0.4)), nowe: t < WGR[0] ? 0 : k(t, WGR[0], WGR[1], IO), ...o })
  const wsun = (a: number[], g = 0.6) => a.forEach((x) => { B.dz('wysun', x + 0.04, 0.35); B.dz('klik', x + 0.24, g) })
  const spad = (a: number) => [0, 1, 2].forEach((i) => B.dz('uderzenie', a + i * 0.13 + 0.2, 0.85 - i * 0.1))
  /** cień obejmuje drukarkę razem z tablicą */
  const szer = (c: Kadr) => (Math.abs(c.poz[2] - c.cel[2]) > 30 ? { cienCel: [SRT, 6, 1] as V3, cienR: 34 } : {})

  // ───── kadry wspólne ─────
  const W0 = { az: 9, el: 9, d: 64 * DM, cel: [SRT, YG * 0.44 + 1.9, 2] as V3, fov: 26 }
  const TB = { az: 7, el: 7, d: 40.5, cel: [BX - 0.8, 8.7, 3] as V3, fov: 26 }

  // ═════ 1. Nazwa; z boku drukarki wysuwa się tablica pamięci, suwaki idą w górę; wyłączenie: czerwone zalanie i wszystkie wracają ═════
  const k1: Kl[] = [
    ...nz.kad,
    { t: nz.N + 0.62, ...W0, d: W0.d * 1.02 },
    { t: OFF1, ...W0, az: 11, d: W0.d * 0.95 },
    { t: OFF1 + 0.7, ...W0, az: 13, d: W0.d * 0.9, cel: [SRT + 1.4, W0.cel[1] - 0.4, 2] },
    { t: N2 + 0.4, ...W0, az: 15, d: W0.d * 0.86, cel: [SRT + 1.8, W0.cel[1] - 0.6, 2] },
  ]
  const f1 = (t: number) => bieg(t, 0.2, nz.N + 0.5, 6.2)
  const poza1 = (kol: string | null): Poza => (d, t) => {
    const c = lot(t, k1)
    stan(d, H, 'gotowa', t, { moc: prad(t) })
    d.etykiety({ posuw: f1(t), wystaje: 0.4 + f1(t), druk: 'druk' })
    d.wcisnij('moc', trzymaj(t, OFF1 - 0.1, OFF1 + 0.12))
    const w = k(t, nz.N + 0.1, nz.N + 0.62, OUT)
    if (w > 0.001) tabl(d, t, { poz: [lerp(0, TAB[0], w), 0, TAB[2] - 6 * (1 - w)] })
    nz.rys(d, c, t)
    return { kadr: c, ust: kol ? zalane(kol, c, szer(c)) : swiatlo(c, szer(c)) }
  }
  B.ujecie({ od: 0, poza: poza1(null) })
  B.ujecie({ od: OFF1, krag: { p: H.GUZ.moc, dl: 0.36 }, poza: poza1(CZERW) })
  B.napis('wracają stare wartości', OFF1 + 0.3, N2 - 0.02)
  B.dz('druk', 0.2, 0.4, { dl: nz.N + 0.3 })
  B.dz('kaseta', nz.N + 0.2, 0.7)
  wsun(NAS)
  B.dz('przelacznik', OFF1, 1)
  spad(OFF1 + 0.1)

  // ═════ 2. Suwaki jeszcze raz; co drukarka ma w pamięci; wysuw i anulowanie przez dwie sekundy ═════
  // panel w kadrze niżej, żeby podpis u góry nie zasłaniał rzędu diod
  const PAN = ((): V3 => { const [a, , , b] = H.EKR.rogi; const l = Math.hypot(a[1] - b[1], a[2] - b[2]); const q = K.panel.cel; return [q[0], q[1] + (0.75 * (a[1] - b[1])) / l, q[2] + (0.75 * (a[2] - b[2])) / l] })()
  const k2: Kl[] = [
    { t: N2, ...W0, az: 13, d: W0.d * 0.92 },
    { t: RES[2] + 0.3, ...TB },
    { t: T(2, 'przytrzymaj') - 0.1, ...TB, az: 5, d: 39 },
    kl(HOLD - 0.1, K.panel, { dm: 0.96, cel: PAN }),
    kl(REL + 0.05, K.panel, { az: 2, dm: 0.92, cel: PAN }),
    kl(s3 + 0.62, K.wylot, { az: 4, el: 46, dm: 0.72, cel: [0, H.WYL[1] - 1.2, H.WYL[2] + 3] }),
    kl(T(3, 'ustawieniami') + 0.5, K.wylot, { az: 6, el: 50, dm: 0.66, cel: [0, H.WYL[1] - 1.4, H.WYL[2] + 3.1] }),
    { t: OFF2 + 0.12, ...W0, az: 5, d: 68 * DM, cel: [SRT - 6, W0.cel[1] - 0.2, 2] },
    { t: ON2 + 0.3, ...W0, az: 3, d: 66 * DM, cel: [SRT - 6, W0.cel[1] - 0.2, 2] },
    kl(DR2[1] - 0.1, K.wylot, { az: 2, el: 46, dm: 0.72, cel: [0, H.WYL[1] - 1.2, H.WYL[2] + 3] }),
    kl(N3p + 0.5, K.wylot, { az: 2, el: 48, dm: 0.68, cel: [0, H.WYL[1] - 1.3, H.WYL[2] + 3] }),
  ]
  const PE = SKOK + 0.35 // tyle wychodzi, żeby cała etykieta była widoczna
  const ODR = T(3, 'ustawieniami') + 0.62 // odrywa się i staje z boku
  const LA: V3 = [-(H.X + 7.4), 7.6, 8]
  const poza2: Poza = (d, t) => {
    const c = lot(t, k2)
    stan(d, H, 'gotowa', t, { moc: prad(t) })
    if (t < ODR) pasek(d, 'moja', PE * k(t, DR1[0], DR1[1], (v) => v), Math.max(0.3, PE * k(t, DR1[0], DR1[1], (v) => v)))
    else {
      const p = PE * k(t, DR2[0], DR2[1], (v) => v)
      pasek(d, 'stara', p, Math.max(0.3, p))
      stojaca(d, 'moja', 'A', LA, k(t, ODR, ODR + 0.62, IO), PE)
    }
    d.wcisnij('feed', trzymaj(t, HOLD, REL))
    d.wcisnij('anuluj', trzymaj(t, HOLD, REL))
    d.wcisnij('moc', Math.max(trzymaj(t, OFF2 - 0.08, OFF2 + 0.12), trzymaj(t, ON2 - 0.06, ON2 + 0.14)))
    tabl(d, t)
    return { kadr: c, ust: swiatlo(c, szer(c)) }
  }
  B.ujecie({ od: N2, krag: { p: H.GUZ.moc, dl: 0.4 }, poza: poza2 })
  B.dz('przelacznik', ON1, 0.8)
  B.dz('lampka', ON1 + 0.2, 0.6)
  wsun(RES)
  B.napis('wartości w pamięci', T(2, 'co'), T(2, 'przytrzymaj') + 0.1)
  B.napis('wysuw i anulowanie', T(2, 'przyciski') + 0.12, REL + 0.02)
  for (const i of ['feed', 'anuluj'] as const) B.R.push({ i, od: HOLD, doo: REL, poza: poza2 })
  B.N.push({ od: HOLD - 0.3, doo: REL + 0.3, el: (t) => <Czas t={t} od={HOLD - 0.3} a={HOLD} b={REL} doo={REL + 0.3} sek={2} /> })
  B.dz('guziki', HOLD, 1)
  B.dz('klik', HOLD + 1, 0.4)
  B.dz('klik', REL, 0.6)

  // ═════ 3. Etykieta z ustawieniami; wyłącz, włącz, druga etykieta; obie obok siebie, ramka porównuje wiersz po wierszu ═════
  B.dz('druk', DR1[0], 0.55, { dl: DR1[1] - DR1[0] })
  B.napis('etykieta z ustawieniami', DR1[0] + 0.3, ODR + 0.12)
  B.dz('oderwij', ODR, 0.8)
  B.napis('wyłącz i włącz', OFF2 - 0.02, T(3, 'wydrukuj') - 0.1)
  B.dz('przelacznik', OFF2, 1)
  spad(OFF2 + 0.1)
  B.dz('przelacznik', ON2, 0.9)
  B.dz('lampka', ON2 + 0.2, 0.5)
  B.dz('druk', DR2[0], 0.55, { dl: DR2[1] - DR2[0] })
  B.napis('druga etykieta', DR2[0] + 0.1, N3p + 0.02)
  const YL = 42
  const XA = 6.55
  const wys = (i: number) => YL + SKOK / 2 - wiersz(i)
  const k3: Kl[] = [
    { t: N3p, az: -5, el: 5, d: 35, cel: [0, YL + 0.3, 0], fov: 26 },
    { t: ROZ, az: 0, el: 6, d: 31.5, cel: [0, YL + 0.5, 0], fov: 26 },
    { t: N4b + 0.4, az: 4, el: 6, d: 30.2, cel: [0, YL + 0.5, 0], fov: 26 },
  ]
  const poza3 = (kol: string | null): Poza => (d, t) => {
    const c = lot(t, k3)
    stan(d, H, 'gotowa', t)
    const x = XA + 9 * (1 - k(t, N3p, N3p + 0.46, OUT))
    stojaca(d, 'moja', 'A', [-x, YL, 0])
    stojaca(d, 'stara', 'B', [x, YL, 0])
    return { kadr: c, ust: kol ? zalane(kol, c) : swiatlo(c) }
  }
  const p3 = poza3(null)
  B.ujecie({ od: N3p, krag: { p: [0, H.WYL[1] - 1.2, H.WYL[2] + 3], dl: 0.4 }, poza: p3 })
  B.napis('porównaj obie', N3p + 0.16, ROZ - 0.02)
  const PO: [number, number] = [N3p + 0.5, ROZ - 0.12]
  B.N.push({
    od: PO[0], doo: ROZ + 0.02, poza: p3,
    el: (t, c) => {
      const f = Math.min(2, (3 * (t - PO[0])) / (PO[1] - PO[0]))
      const i = Math.floor(f)
      const w = i + (i < 2 ? k(f - i, 0.55, 1) : 0)
      const y = wys(w)
      const P = [[-XA - 4.85, y + 0.44], [XA + 4.85, y + 0.44], [XA + 4.85, y - 0.44], [-XA - 4.85, y - 0.44]].map(([a, b]) => naEkran(c, [a, b, 0.05]))
      return <svg width={1920} height={1080} style={{ ...PELNE, opacity: k(t, PO[0], PO[0] + 0.12) }}><path d={`M${P.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`} fill="none" stroke={POM} strokeWidth={9} strokeLinejoin="round" /></svg>
    },
  })
  ;[0, 1, 2].forEach((i) => B.dz('klik', PO[0] + (i * (PO[1] - PO[0])) / 3, 0.5))

  // ═════ 4. Różnią się: żółte zalanie; program przesuwa suwaki i nie wysyła zapisu, potem ostatni wiersz zatrzaskuje zapadki ═════
  B.ujecie({ od: ROZ, krag: { p: [0, wys(1), 0], dl: 0.36 }, poza: poza3(ZOLTE) })
  B.napis('różnią się', ROZ + 0.14, N4b + 0.02)
  ;[0, 1, 2].forEach((i) => {
    const a = ROZ + 0.2 + i * 0.12
    B.N.push({ od: a, doo: N4b + 0.12, el: (t, c) => <Znak t={t} od={a} doo={N4b + 0.12} kadr={c} p={[0, wys(i), 0]} rozne r={20} /> })
    B.dz('dotyk', a + 0.04, 0.7)
  })
  B.dz('uderzenie', ROZ + 0.04, 0.9)
  const KAR: V3 = [BX + 17.4, 0, 3]
  const k4: Kl[] = [
    { t: N4b, az: 11, el: 8, d: 52, cel: [BX + 7.4, 7.9, 3], fov: 26 },
    { t: niez, az: 6, el: 7, d: 47.5, cel: [BX + 8, 7.6, 3], fov: 26 },
    { t: ZAP, az: 2, el: 7, d: 45.5, cel: [BX + 8.6, 7.5, 3], fov: 26 },
    { t: N5 + 0.4, az: -3, el: 7, d: 42.5, cel: [BX + 7.6, 7.4, 3], fov: 26 },
  ]
  const poza4: Poza = (d, t) => {
    const c = lot(t, k4)
    stan(d, H, 'gotowa', t)
    tabl(d, t)
    const n = t < PRO2[0] - 0.1 ? PRO1.filter((a) => t >= a).length : PRO2.filter((a) => t >= a).length
    karta(d, KAR, n, t > niez - 0.1 && t < ZAP, k(t, ZAP - 0.06, ZAP + 0.44, OUT))
    return { kadr: c, ust: swiatlo(c, { cienCel: [BX + 7, 6, 1], cienR: 30 }) }
  }
  B.ujecie({ od: N4b, krag: { p: [0, wys(1), 0], dl: 0.42 }, poza: poza4 })
  wsun(PRO1, 0.7)
  B.napis('program zmienia ustawienia', N4b + 0.26, T(4, 'ale') - 0.02)
  B.napis('brak polecenia zapisu', T(4, 'ich') - 0.06, T(4, 'na') - 0.02)
  spad(niez + 0.04)
  wsun(PRO2, 0.5)
  B.napis('na końcu polecenie zapisu', T(4, 'musi') - 0.1, N5 - 0.04)
  B.dz('wysun', ZAP, 0.8)
  ;[0, 1, 2].forEach((i) => B.dz('dzwignia', ZAT + 0.06 + i * 0.08, 0.8))

  // ═════ 5. Są takie same, a wydruk inny: sterownik zasłania dwa suwaki własnymi wartościami; zmiana w jego oknie ═════
  const YB = YL - SKOK - 1.7
  const k5: Kl[] = [
    { t: N5, az: 4, el: 6, d: 33, cel: [0, YL + 0.4, 0], fov: 26 },
    { t: inny - 0.16, az: 1, el: 6, d: 32, cel: [0, YL + 0.4, 0], fov: 26 },
    { t: inny + 0.42, az: 0, el: 5, d: 42, cel: [0, YL - 2.6, 0], fov: 26 },
    { t: N5b + 0.4, az: -3, el: 5, d: 40.5, cel: [0, YL - 2.7, 0], fov: 26 },
  ]
  const poza5: Poza = (d, t) => {
    const c = lot(t, k5)
    stan(d, H, 'gotowa', t)
    stojaca(d, 'moja', 'A', [-XA, YL, 0])
    stojaca(d, 'moja', 'C', [XA, YL, 0])
    if (t > inny - 0.14) stojaca(d, 'blady', 'D', [0, lerp(YB - 13, YB, k(t, inny - 0.14, inny + 0.3, OUT)), 0.6])
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: N5, krag: { p: [BX + 1, 7, 3], dl: 0.42 }, poza: poza5 })
  B.napis('takie same', T(5, 'są') + 0.06, inny - 0.06)
  B.napis('wydruk jest inny', inny + 0.06, N5b + 0.04)
  ;[0, 1, 2].forEach((i) => {
    const a = T(5, 'takie') - 0.14 + i * 0.1
    B.N.push({ od: a, doo: inny + 0.1, el: (t, c) => <Znak t={t} od={a} doo={inny + 0.1} kadr={c} p={[0, wys(i), 0]} rozne={false} r={20} /> })
    B.dz('dotyk', a + 0.04, 0.5)
  })
  B.N.push({ od: inny + 0.22, doo: N5b + 0.2, el: (t, c) => <Znak t={t} od={inny + 0.22} doo={N5b + 0.2} kadr={c} p={[0, YL - SKOK / 2 - 0.85, 0]} rozne r={26} /> })
  B.dz('wysun', inny, 0.6)
  B.dz('uderzenie', inny + 0.26, 0.7)

  const MON: V3 = [150, 0, 0]
  const MA = -0.06
  const M = monitorOkien(MON, MA)
  /** tablica pomniejszona, stoi przed prawą częścią ekranu */
  const SK = 0.66
  const obok = (u: number): V3 => { const q = M.p(u, 540); return [q[0], 26.6, q[2] + 6] }
  const naPom = (P: V3, x: number, y: number, z: number): V3 => [P[0] + SK * (x * Math.cos(MA) + z * Math.sin(MA)), P[1] + SK * (y + 0.25), P[2] + SK * (-x * Math.sin(MA) + z * Math.cos(MA))]
  const T5 = obok(1352)
  const cieM = (c: Kadr) => swiatlo(c, { cienCel: [MON[0] + 4, 28, 4], cienR: 32 })
  const k5b: Kl[] = [
    M.kam(N5b, 1010, 50, { az: 4 }),
    M.kam(POLA[0], 1010, 44, { az: 1 }),
    M.kam(ZM[0], 1010, 42.5, { az: -2 }),
    M.kam(ZOL + 0.4, 1010, 41, { az: -4 }),
  ]
  const oknoD = (t: number): Ekran => {
    const W = [warstwa(`druk-${KOD}`, DRUK)]
    if (!H.t) W.push(warstwa('druk-termiczny', DRUK))
    if (t >= ZM[0]) W.push(warstwa('druk-z18', DRUK))
    if (t >= ZM[1]) W.push(warstwa('druk-p3', DRUK))
    return { warstwy: W }
  }
  const FZ = [M.srodek(DRUK, DRUK.zacz), M.srodek(DRUK, DRUK.predk)]
  const poza5b: Poza = (d, t) => {
    const c = lot(t, k5b)
    stan(d, H, 'gotowa', t)
    d.dod.pokazMonitor(MON, MA, oknoD(t))
    tabl(d, t, { poz: T5, obrY: MA, sk: SK })
    plytki(d).forEach((p, i) => {
      const a = POLA[i] + 0.12
      if (t < a) return
      const q = SUWAKI[i]
      const u = lerp(i ? q.fab : 0.704, q.moja, k(t, ZM[i] + 0.06, ZM[i] + 0.44, SPR))
      const x = k(t, a, a + 0.46, IO)
      const cel = naPom(T5, KX[i] + SX, yS(u), 1.75)
      const z = lerp3([FZ[i][0], FZ[i][1], FZ[i][2] + 0.5], cel, x)
      p.g.visible = true
      p.g.position.set(z[0], z[1], z[2] + 3 * Math.sin(Math.PI * x))
      p.g.rotation.y = MA
      p.g.scale.setScalar(SK * lerp(0.4, 1, k(x, 0, 0.5)))
      p.m.color.set(miesz(NIEB, POM, k(t, ZM[i] + 0.36, ZM[i] + 0.6)))
      p.tx.material.map = liczba(q.w(u))
    })
    return { kadr: c, ust: cieM(c) }
  }
  B.ujecie({ od: N5b, krag: { p: [0, YB, 0.6], dl: 0.42 }, poza: poza5b })
  const NM = { y: 44 }
  B.napis('sterownik ma własne wartości', N5b + 0.34, T(5, 'zmień') - 0.04, NM)
  B.napis('zmień je w sterowniku', T(5, 'zmień') + 0.06, ZOL - 0.02, NM)
  ;[DRUK.zacz, DRUK.predk].forEach((q, i) => {
    B.N.push({ od: POLA[i] - 0.1, doo: ZOL + 0.1, poza: poza5b, el: (t, c) => <Obwod t={t} od={POLA[i] - 0.1} doo={ZOL + 0.1} kadr={c} P={M.rogi(DRUK, q)} kol={t > ZM[i] + 0.4 ? ZIEL : ZOLTE} ods={7} /> })
    B.dz('wysun', POLA[i] + 0.16, 0.6)
    B.dz('klik', POLA[i] + 0.56, 0.7)
    B.dz('dotyk', ZM[i], 0.9)
    B.dz('klik', ZM[i] + 0.4, 0.7)
  })
  B.N.push({
    od: POLA[1] + 0.2, doo: ZOL + 0.08, poza: poza5b,
    el: (t, c) => {
      const w = (p: V3, dx: number, dy: number): V3 => [p[0] + dx, p[1] + dy, p[2]]
      const st = w(FZ[1], 1, -9)
      const [a, b] = [w(FZ[0], 3.9, -0.1), w(FZ[1], 3.9, -0.1)]
      return <Kursor t={t} od={POLA[1] + 0.2} doo={ZOL + 0.08} kadr={c} p={lerp3(lerp3(st, a, k(t, POLA[1] + 0.3, ZM[0] - 0.1, IO)), b, k(t, ZM[0] + 0.24, ZM[1] - 0.1, IO))} klik={ZM} />
    },
  })
  B.dz('szum', N5b + 0.1, 0.4)

  // ═════ 6. Znikają dalej: żółte zalanie, zapadki puszczają; ustawienia fabryczne: pauza i wysuw przy włączaniu ═════
  const k6: Kl[] = [
    { t: ZOL, ...W0, az: 8, d: W0.d * 0.98 },
    { t: N6b, ...W0, az: 10, d: W0.d * 0.93 },
    { t: fabr - 0.2, ...TB, az: 6, d: 39.4 },
    { t: fabr + 0.24, ...TB, az: 5, d: 38.8 },
    kl(OFF3 + 0.3, K.panel, { az: -4, dm: 0.98, cel: PAN }),
    kl(ON3, K.panel, { az: 1, dm: 0.92, cel: PAN }),
    kl(N7 + 0.4, K.panel, { az: 4, dm: 0.9, cel: PAN }),
  ]
  const poza6 = (kol: string | null): Poza => (d, t) => {
    const c = lot(t, k6)
    stan(d, H, 'gotowa', t, { moc: prad(t) })
    if (t > ON3 && t < STA + 0.2)
      for (const i of ['status', 'pause', 'data', 'supplies', 'network'] as const) {
        const m = k(t, ON3 + 0.08, ON3 + 0.16) * (i === 'status' ? 1 : 1 - k(t, STA, STA + 0.1))
        d.dioda(i, i === 'status' ? miesz('#F5B400', '#2FD36B', k(t, STA, STA + 0.12)) : '#F5B400', m)
      }
    d.etykiety({ posuw: 0, wystaje: 0.3, druk: 'puste' })
    d.wcisnij('moc', Math.max(trzymaj(t, OFF3 - 0.08, OFF3 + 0.12), trzymaj(t, ON3 - 0.06, ON3 + 0.14)))
    for (const i of ['pauza', 'feed'] as const) d.wcisnij(i, trzymaj(t, HOLD3, STA + 0.3))
    tabl(d, t)
    return { kadr: c, ust: kol ? zalane(kol, c, szer(c)) : swiatlo(c, szer(c)) }
  }
  B.ujecie({ od: ZOL, krag: { p: naPom(T5, 0, 7, 0), dl: 0.36 }, poza: poza6(ZOLTE) })
  B.napis('ustawienia znowu znikają', ZOL + 0.2, N6b + 0.02)
  B.dz('przelacznik', ZOL, 0.9)
  spad(ZOL + 0.16)
  const p6 = poza6(null)
  B.ujecie({ od: N6b, krag: { p: LEDS, dl: 0.42 }, poza: p6 })
  B.napis('ustawienia fabryczne', T(6, 'ustawienia') - 0.04, OFF3 - 0.12)
  B.dz('lampka', N6b + 0.2, 0.6)
  B.dz('dotyk', fabr - 0.44, 0.8)
  B.napis('wyłącz', OFF3 - 0.02, HOLD3 - 0.36)
  B.napis('pauza i wysuw', HOLD3 - 0.28, ON3 - 0.14)
  B.napis('puść, gdy świeci tylko STATUS', ON3 - 0.06, N7 + 0.02)
  B.R.push({ i: 'moc', od: OFF3 - 0.1, doo: OFF3 + 0.2, poza: p6 })
  for (const i of ['pauza', 'feed'] as const) B.R.push({ i, od: HOLD3, doo: STA + 0.24, poza: p6 })
  B.R.push({ i: 'moc', od: ON3 - 0.1, doo: ON3 + 0.2, poza: p6 })
  B.dz('przelacznik', OFF3, 1)
  B.dz('guziki', HOLD3, 1)
  B.dz('przelacznik', ON3, 1)
  B.dz('lampka', ON3 + 0.1, 0.6)
  B.dz('klik', STA, 0.8)

  // ═════ 7. Suwaki przy znacznikach; oprogramowanie jeszcze raz: rama przejeżdża po tablicy; strona ze sterownikami ═════
  const k7: Kl[] = [
    { t: N7, ...TB, az: 8, d: 41 },
    { t: N7b + 0.4, ...TB, az: 4, d: 38 },
  ]
  B.ujecie({
    od: N7, krag: { p: LEDS, dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k7)
      stan(d, H, 'gotowa', t)
      tabl(d, t)
      return { kadr: c, ust: swiatlo(c, szer(c)) }
    },
  })
  FAB.forEach((a) => B.dz('klik', a + 0.24, 0.7))
  B.dz('wysun', FAB[0], 0.6)
  const OP = { ...PLIK, x: 262 }
  const T7 = obok(1392)
  const k7b: Kl[] = [
    M.kam(N7b, 960, 52, { az: 4 }),
    M.kam(SEND, 960, 47, { az: 0 }),
    M.kam(N7c + 0.4, 960, 45, { az: -3 }),
  ]
  const poza7b: Poza = (d, t) => {
    const c = lot(t, k7b)
    stan(d, H, 'gotowa', t)
    d.dod.pokazMonitor(MON, MA, { warstwy: [warstwa(`tools-plik-${KOD}`, OP)] })
    tabl(d, t, { poz: T7, obrY: MA, sk: SK })
    return { kadr: c, ust: cieM(c) }
  }
  B.ujecie({ od: N7b, krag: { p: nt(0, 7), dl: 0.42 }, poza: poza7b })
  B.napis('oprogramowanie jeszcze raz', N7b + 0.26, N7c + 0.02, NM)
  B.N.push({ od: SEND - 0.5, doo: WGR[1], poza: poza7b, el: (t, c) => <Obwod t={t} od={SEND - 0.5} doo={WGR[1]} kadr={c} P={M.rogi(OP, OP.wyslij)} kol={ZOLTE} ods={7} /> })
  B.N.push({
    od: N7b + 0.4, doo: N7c + 0.1, poza: poza7b,
    el: (t, c) => { const p = M.srodek(OP, OP.wyslij); return <Kursor t={t} od={N7b + 0.4} doo={N7c + 0.1} kadr={c} p={lerp3([p[0] - 5, p[1] + 5, p[2]], [p[0] + 1, p[1] - 0.2, p[2]], k(t, N7b + 0.42, SEND - 0.08, IO))} klik={[SEND]} /> },
  })
  B.dz('klik', SEND, 0.9)
  B.dz('nasun', WGR[0], 0.8)
  B.dz('kaseta', WGR[1] - 0.04, 0.7)
  const STR = (t: number) => ({ x: 0, y: -550 * k(t, T(7, 'na') - 0.1, T(7, 'zakładce') + 0.1, IO), w: 1840 })
  const FIR = [451, 1344, 701, 1449] as const
  const KLI = T(7, 'sterowniki') + 0.34
  const k7c: Kl[] = [
    M.kam(N7c, 920, 62, { az: 4 }),
    M.kam(T(7, 'stronie'), 920, 53, { az: 1 }),
    M.kam(T(7, 'zakładce') + 0.5, 620, 44, { az: -2, cel: M.p(620, 330) }),
    M.kam(N8 + 0.4, 600, 42, { az: -4, cel: M.p(600, 345) }),
  ]
  const poza7c: Poza = (d, t) => {
    const c = lot(t, k7c)
    stan(d, H, 'gotowa', t)
    d.dod.pokazMonitor(MON, MA, { warstwy: [{ img: 'strona-sterowniki', ...STR(t) }] })
    return { kadr: c, ust: cieM(c) }
  }
  B.ujecie({ od: N7c, krag: { p: M.srodek(OP, OP.wyslij), dl: 0.42 }, poza: poza7c })
  B.napis('serwis-zebry.pl/sterowniki', N7c + 0.36, N8 + 0.02, NM)
  B.dz('szum', N7c + 0.1, 0.4)
  const OBF = T(7, 'zakładce') + 0.12
  B.N.push({ od: OBF, doo: N8 + 0.1, poza: poza7c, el: (t, c) => <Obwod t={t} od={OBF} doo={N8 + 0.1} kadr={c} P={M.rogi(STR(t), FIR)} kol={ZOLTE} ods={7} /> })
  B.N.push({
    od: OBF, doo: N8 + 0.08, poza: poza7c,
    el: (t, c) => { const p = M.srodek(STR(9e9), FIR); return <Kursor t={t} od={OBF} doo={N8 + 0.08} kadr={c} p={lerp3([p[0] + 9, p[1] - 5, p[2]], [p[0] + 0.6, p[1] - 0.2, p[2]], k(t, OBF + 0.04, KLI - 0.08, IO))} klik={[KLI]} /> },
  })
  B.dz('klik', KLI, 0.9)

  // ═════ 8. Wszystko od nowa i zapis; wyłączenie: sprężyny szarpią, zapadki trzymają; zielone zalanie i GOTOWE ═════
  const k8: Kl[] = [
    { t: N8, ...TB, az: 10, d: 42 },
    { t: ZAT8 + 0.2, ...TB, az: 7, d: 39 },
    { t: OFF4 + 0.06, ...W0, az: 8, d: W0.d * 0.94 },
    { t: MOC, ...W0, az: 5, d: W0.d * 0.88 },
    { t: got - 0.12, az: 3, el: 8.5, d: 71 * DM, cel: [SRT, YG * 0.7, 0], fov: 26 },
    { t: CZE, az: 1, el: 8.5, d: 69.5 * DM, cel: [SRT, YG * 0.7, 0], fov: 26 },
    { t: ply - 0.1, az: 5, el: 9, d: 62 * DM, cel: [SRT * 0.86, YG * 0.5, 2], fov: 26 },
    { t: zgl + 0.4, az: 7, el: 9, d: 58 * DM, cel: [SRT * 0.8, YG * 0.5, 2], fov: 26 },
  ]
  const hG = haslo({ tx: 'GOTOWE', ref: lot(got - 0.02, k8, { dryf: 0 }), szer: 0.7 })
  const poza8 = (kol: string | null): Poza => (d, t) => {
    const c = lot(t, k8)
    stan(d, H, 'gotowa', t, { moc: prad(t) })
    d.etykiety({ posuw: 0, wystaje: 0.3, druk: 'puste' })
    d.wcisnij('moc', Math.max(trzymaj(t, OFF4 - 0.08, OFF4 + 0.12), trzymaj(t, ON4 - 0.06, ON4 + 0.14), trzymaj(t, CZE - 0.08, CZE + 0.12)))
    tabl(d, t)
    if (kol === ZIEL) hG(d, c, oknoSlowa(t, got - 0.06, CZE - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, got - 0.06, got + 0.2, OUT)) })
    return { kadr: c, ust: kol ? zalane(kol, c, szer(c)) : swiatlo(c, szer(c)) }
  }
  B.ujecie({ od: N8, krag: { p: M.srodek(STR(9e9), FIR), dl: 0.42 }, poza: poza8(null) })
  wsun(OD8, 0.8)
  ;[0, 1, 2].forEach((i) => B.dz('dzwignia', ZAT8 + 0.06 + i * 0.08, 0.8))
  B.napis('ustawienia od nowa', N8 + 0.3, OFF4 - 0.18)
  B.napis('wyłącz', OFF4 - 0.08, ON4 - 0.16)
  B.napis('włącz', ON4 - 0.08, MOC - 0.02)
  B.dz('przelacznik', OFF4, 1)
  SZA.forEach((a) => B.dz('napiecie', a, 0.7))
  B.dz('przelacznik', ON4, 1)
  B.ujecie({ od: MOC, krag: { p: LEDS, dl: 0.36 }, poza: poza8(ZIEL) })
  B.napis('ustawienia zostały', MOC + 0.18, got - 0.2)
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.06, 1)
  B.dz('uderzenie', got - 0.02, 0.9)

  // ═════ 9. Znikają dalej: czerwone zalanie, zapadki puszczają; płyta główna ═════
  B.ujecie({ od: CZE, krag: { p: nt(0, 7), dl: 0.36 }, poza: poza8(CZERW) })
  B.dz('przelacznik', CZE, 0.9)
  spad(CZE + 0.16)
  B.napis('ustawienia dalej znikają', CZE + 0.2, ply - 0.34)
  const PLY: V3 = [0, YG * 0.42, 9]
  B.N.push({ od: ply - 0.24, doo: zgl - 0.02, el: (t, c) => <Plyta t={t} od={ply - 0.24} doo={zgl - 0.02} kadr={c} p={PLY} /> })
  B.napis('płyta główna', ply - 0.16, zgl - 0.06)
  B.dz('prasa', ply - 0.16, 0.8)
  B.dz('syk', ply + 0.24, 0.4)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: PLY })
  return q
}

const O620 = ['druk-zd620', 'druk-termiczny', 'druk-z18', 'druk-p3', 'tools-plik-zd620', 'strona-sterowniki']
const O621 = ['druk-zd621', 'druk-termiczny', 'druk-z18', 'druk-p3', 'tools-plik-zd621', 'strona-sterowniki']
export const Zd620dNieZapisujeUstawien = utworzFilm('ZD620d', nieZapisuje, O620)
export const Zd620tNieZapisujeUstawien = utworzFilm('ZD620t', nieZapisuje, O620)
export const Zd621dNieZapisujeUstawien = utworzFilm('ZD621d', nieZapisuje, O621)
export const Zd621tNieZapisujeUstawien = utworzFilm('ZD621t', nieZapisuje, O621)
