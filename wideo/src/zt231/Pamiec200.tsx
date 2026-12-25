import React from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, OUT, TUSZ, clamp01, drga, impuls, k, lerp } from '../hc100/wspolne'
import { DRUK, monitorOkien, warstwa } from '../zd220/okna'
import { IOQ, SPR, bieg, czerwono, jasno, lerp3, lot, type Kl } from './Film'
import { NIEB } from './Kreski'
import { BLEDY, GORA200, GOTOWA, KL, Lcd, RDY, kadry200, mieszR, naPanelu, poz, prostokat } from './Zestaw200'
import { LCD_W, type StanLcd } from './lcd200'
import { plotno, tekstura, type Drukarka } from './model'
import { ZIEL, ZOLTE, haslo, odl, oknoSlowa, panel, scenaKoncowa, utworzFilm, wBok, wcis, zalane, type Budowa, type Koniec, type Ujecie } from './Zestaw'
import { swiezo } from './Znaki200'
import type { Poza } from './Zasoby'

// Brak pamięci (ZT230): OUT OF MEMORY.
// Motyw: pojemnik, który się przelewa. Pamięć drukarki to pojemnik o stałej wysokości, a wszystko, co trzeba w nim zapisać
// (grafiki, czcionki, formaty), to klocki sypiące się z góry. Gdy brakuje miejsca, klocki przechodzą przez krawędź i zalewają kadr.
// Na dnie leży pole druku: szerokość druku większa niż etykieta to puste pole, które też zajmuje miejsce. Po zmianie 832 na 400
// puste pole znika i cały stos opada. Ruch klocków policzyła wcześniej symulacja brył; w pliku są tylko jej klatki (ZSYP, na końcu).

const BIEL = '#FFFFFF'
const NIEB3 = '#1874B2' // niebieski brył: w świetle sceny wychodzi jak NIEB na płasko
const CIEM = '#22303B'
const JAS = '#F4F6F7'
const SZKLO = '#5C6C78'

// ───────────────────────── klocki ─────────────────────────

/** wymiary klocków w cm; N… = klocki nazwane przez lektora, E = obraz etykiety po zmianach */
const ROZ: Record<string, V3> = { G: [5.6, 4.4, 4.0], C: [3.6, 3.6, 3.6], F: [6.2, 2.4, 3.6], g: [4.2, 3.4, 3.2], c: [2.8, 2.8, 2.8], NG: [7.6, 6.0, 4.6], NF: [9.0, 3.4, 4.8], NO: [7.2, 5.4, 4.4], E: [7.2, 5.4, 4.4], D: [6.4, 4.6, 4.2] }
const RODZ: Record<string, 'grafika' | 'czcionka' | 'format' | 'obraz' | 'dane'> = { G: 'grafika', g: 'grafika', NG: 'grafika', C: 'czcionka', c: 'czcionka', F: 'format', NF: 'format', NO: 'obraz', E: 'obraz', D: 'dane' }
const TLA = { grafika: NIEB3, czcionka: CIEM, format: JAS, obraz: JAS, dane: CIEM }
const PASKI = [3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2, 4, 2]
/** jedna ściana klocka: x, y, szerokość i wysokość w jednostkach rysunku */
const sciana = (c: CanvasRenderingContext2D, r: keyof typeof TLA, x: number, y: number, w: number, h: number) => {
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  c.fillStyle = TLA[r]
  c.fillRect(x, y, w, h)
  const m = Math.min(w, h)
  const [cx, cy] = [x + w / 2, y + h / 2]
  if (r === 'grafika') {
    // znak obrazka: ramka, słońce i dwie góry
    const [a, b] = [Math.min(w * 0.66, h * 0.9), Math.min(h * 0.62, w * 0.5)]
    c.strokeStyle = c.fillStyle = BIEL
    c.lineWidth = m * 0.055
    c.beginPath()
    c.roundRect(cx - a / 2, cy - b / 2, a, b, m * 0.06)
    c.stroke()
    c.beginPath()
    c.arc(cx - a * 0.22, cy - b * 0.18, m * 0.065, 0, 7)
    c.fill()
    c.beginPath()
    c.moveTo(cx - a * 0.4, cy + b * 0.36)
    c.lineTo(cx - a * 0.12, cy + b * 0.02)
    c.lineTo(cx + a * 0.02, cy + b * 0.18)
    c.lineTo(cx + a * 0.18, cy - b * 0.14)
    c.lineTo(cx + a * 0.4, cy + b * 0.36)
    c.fill()
  } else if (r === 'czcionka' || r === 'dane') {
    c.fillStyle = BIEL
    c.textAlign = 'center'
    c.font = `800 ${r === 'dane' ? Math.min(h * 0.5, w * 0.34) : m * 0.56}px ${FONT}`
    c.fillText(r === 'dane' ? 'dane' : 'Aa', cx, cy + (r === 'dane' ? Math.min(h * 0.5, w * 0.34) * 0.3 : m * 0.2))
  } else if (r === 'format') {
    c.fillStyle = '#7F909B'
    const n = h > w * 0.8 ? 4 : 3
    const s = (h * 0.62) / (n * 2 - 1)
    for (let i = 0; i < n; i++) c.fillRect(x + w * 0.12, y + h * 0.19 + i * 2 * s, w * [0.76, 0.52, 0.66, 0.4][i], s)
  } else {
    // obraz etykiety: kod kreskowy i wiersz tekstu
    c.fillStyle = CIEM
    const s = (w * 0.72) / PASKI.reduce((a, b) => a + b, 0)
    let p = x + w * 0.14
    PASKI.forEach((v, i) => {
      if (i % 2 === 0) c.fillRect(p, y + h * 0.17, v * s, h * 0.42)
      p += v * s
    })
    c.fillRect(x + w * 0.14, y + h * 0.69, w * 0.5, h * 0.12)
  }
  c.restore()
}
/** bryła i jej tekstura: trzy ściany na jednym płótnie, więc klocek to jedno rysowanie */
const bryla = (typ: string) => {
  const [a, b, h] = ROZ[typ]
  const g = new RoundedBoxGeometry(a, b, h, 3, 0.3)
  const S = 46
  const SC: [number, number][] = [[h, b], [a, h], [a, b]] // boczna, górna, przednia
  const W = Math.max(...SC.map((q) => q[0]))
  const H = SC.reduce((s, q) => s + q[1], 0)
  const q = plotno(W * S, H * S)
  const c = q.getContext('2d')!
  c.scale(S, S)
  c.fillStyle = TLA[RODZ[typ]]
  c.fillRect(0, 0, W, H)
  const Y = [0, SC[0][1], SC[0][1] + SC[1][1]]
  SC.forEach((z, i) => sciana(c, RODZ[typ], 0, Y[i], z[0], z[1]))
  const uv = g.attributes.uv as THREE.BufferAttribute
  const na = uv.count / 6
  for (let i = 0; i < uv.count; i++) {
    const s = Math.floor(Math.floor(i / na) / 2)
    const [u, v] = [clamp01(uv.getX(i)), clamp01(uv.getY(i))]
    uv.setXY(i, (u * SC[s][0]) / W, 1 - (Y[s] + (1 - v) * SC[s][1]) / H)
  }
  g.clearGroups()
  return { g, m: new THREE.MeshStandardMaterial({ map: tekstura(q), roughness: 0.62 }) }
}

type Klocek = { typ: string; od: number; doo: number; kl: Float32Array; m: THREE.Mesh }
const KLATEK = 30 // klatek symulacji na sekundę

// ───────────────────────── pojemnik ─────────────────────────

/** środek dna pojemnika w świecie; wymiary wnętrza: szerokość = cała głowica (832 punkty), głębokość, dno i krawędź */
const TK: V3 = [31, 0, 6]
const [TW, TG, DNO, RANT] = [16.6, 9, 1, 23]
const POLE_H = 8.5
const ETY = 8 // szerokość etykiety 5 cm w tej samej skali
const PZ = TG / 2 + 0.75 // tuż przed szybą
/** punkt pojemnika w świecie: x od lewej ścianki, y od podłogi, z od środka */
const wTk = (x: number, y: number, z = PZ): V3 => [TK[0] - TW / 2 + x, y, TK[2] + z]
const naPkt = (szer: number) => Math.round(400 + ((szer - ETY) / (TW - ETY)) * 432)

class Pojemnik {
  g = new THREE.Group()
  private kl: Klocek[] = []
  private pus: THREE.Mesh
  private pusT: THREE.Texture
  private pusM: THREE.MeshStandardMaterial
  private sciany: THREE.Mesh[] = []
  dane: THREE.Mesh
  punkty: THREE.Mesh[] = []
  constructor(d: Drukarka) {
    const pud = (w: number, h: number, gl: number, kol: string, p: V3, r = 0.12) => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, gl, 3, Math.min(r, w / 2.1, h / 2.1, gl / 2.1)), new THREE.MeshStandardMaterial({ color: kol, roughness: 0.6 }))
      m.castShadow = m.receiveShadow = true
      m.position.set(...p)
      this.g.add(m)
      return m
    }
    const [X, Z] = [TW / 2 + 0.3, TG / 2 + 0.3]
    pud(TW + 1.2, DNO, TG + 1.2, SZKLO, [0, DNO / 2, 0], 0.2)
    for (const x of [-X, X]) for (const z of [-Z, Z]) pud(0.6, RANT, 0.6, SZKLO, [x, RANT / 2, z])
    for (const z of [-Z, Z]) pud(TW + 1.2, 0.7, 0.6, SZKLO, [0, RANT, z])
    for (const x of [-X, X]) pud(0.6, 0.7, TG + 1.2, SZKLO, [x, RANT, 0])
    const szyba = (w: number, x: number, z: number, ry: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, RANT - DNO), new THREE.MeshBasicMaterial({ color: '#C9DCE8', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }))
      m.position.set(x, (RANT + DNO) / 2, z)
      m.rotation.y = ry
      m.renderOrder = 3
      this.g.add(m)
    }
    szyba(TW, 0, Z, 0)
    szyba(TW, 0, -Z, 0)
    szyba(TG, -X, 0, Math.PI / 2)
    szyba(TG, X, 0, Math.PI / 2)
    // listwa z nazwą
    const [lw, lh] = [TW + 1.2, 2.5]
    const L = plotno(lw * 60, lh * 60)
    const c = L.getContext('2d')!
    c.scale(60, 60)
    c.fillStyle = SZKLO
    c.fillRect(0, 0, lw, lh)
    c.fillStyle = BIEL
    c.textAlign = 'center'
    c.font = `700 1.55px ${FONT}`
    c.fillText('pamięć drukarki', lw / 2, 1.72)
    pud(lw, lh, 0.5, SZKLO, [0, lh / 2, Z + 0.4], 0.1)
    const nap = new THREE.Mesh(new THREE.PlaneGeometry(lw - 0.3, lh - 0.3), new THREE.MeshStandardMaterial({ map: tekstura(L), roughness: 0.6 }))
    nap.position.set(0, lh / 2, Z + 0.66)
    this.g.add(nap)
    // pole druku: z lewej etykieta, z prawej puste pole w paski
    const [ew, eh] = [ETY, POLE_H]
    const E = plotno(ew * 60, eh * 60)
    const e = E.getContext('2d')!
    e.scale(60, 60)
    e.fillStyle = BIEL
    e.fillRect(0, 0, ew, eh)
    e.fillStyle = CIEM
    e.fillRect(0.7, 0.75, 4.2, 0.62)
    e.fillStyle = '#93A3AE'
    e.fillRect(0.7, 1.75, 6.4, 0.36)
    e.fillRect(0.7, 2.4, 5.2, 0.36)
    e.fillStyle = CIEM
    let p = 0.7
    PASKI.concat(PASKI.slice(0, 9)).forEach((v, i) => {
      if (i % 2 === 0) e.fillRect(p, 3.3, v * 0.115, 2.9)
      p += v * 0.115
    })
    const pole = new THREE.Mesh(new THREE.BoxGeometry(ew, eh, TG - 0.1), [0, 1, 2, 3, 4, 5].map((i) => new THREE.MeshStandardMaterial({ color: i === 4 ? BIEL : '#E4E9EC', map: i === 4 ? tekstura(E) : null, roughness: 0.7 })))
    pole.position.set(-TW / 2 + ew / 2, DNO + eh / 2, 0)
    const Q = plotno(240, 240)
    const u = Q.getContext('2d')!
    u.fillStyle = BIEL
    u.fillRect(0, 0, 240, 240)
    u.strokeStyle = '#A9B6BF'
    u.lineWidth = 40
    for (const s of [-240, -120, 0, 120, 240]) {
      u.beginPath()
      u.moveTo(s - 20, 260)
      u.lineTo(s + 260, -20)
      u.stroke()
    }
    this.pusT = tekstura(Q)
    this.pusT.wrapS = this.pusT.wrapT = THREE.RepeatWrapping
    this.pusM = new THREE.MeshStandardMaterial({ map: this.pusT, roughness: 0.7 })
    const bok = new THREE.MeshStandardMaterial({ color: '#CDD6DC', roughness: 0.7 })
    this.pus = new THREE.Mesh(new THREE.BoxGeometry(1, POLE_H, TG - 0.1), [bok, bok, bok, bok, this.pusM, bok])
    for (const m of [pole, this.pus]) m.castShadow = m.receiveShadow = true
    this.g.add(pole, this.pus)
    // klocki z symulacji
    const B = new Map<string, ReturnType<typeof bryla>>()
    const wez = (t: string) => {
      let b = B.get(t)
      if (!b) B.set(t, (b = bryla(t)))
      return b
    }
    const bin = atob(ZSYP)
    const by = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) by[i] = bin.charCodeAt(i)
    const I = new Int16Array(by.buffer)
    let j = 0
    for (const z of LISTA.split(';')) {
      const [typ, od, doo, n] = z.split(',')
      const kl = new Float32Array(+n * 8)
      for (let i = 0; i < +n; i++, j += 7) {
        const [x, y, q] = [I[j + 4] / 32767, I[j + 5] / 32767, I[j + 6] / 32767]
        kl.set([I[j] / KLATEK, I[j + 1] / 128, I[j + 2] / 128, I[j + 3] / 128, x, y, q, Math.sqrt(Math.max(0, 1 - x * x - y * y - q * q))], i * 8)
      }
      const b = wez(typ)
      const m = new THREE.Mesh(b.g, b.m)
      m.castShadow = m.receiveShadow = true
      m.visible = false
      this.g.add(m)
      this.kl.push({ typ, od: +od, doo: +doo, kl, m })
    }
    const D = wez('D')
    this.dane = new THREE.Mesh(D.g, D.m)
    this.dane.castShadow = this.dane.receiveShadow = true
    d.g.add(this.dane)
    // osiem punktów głowicy: czarne kostki
    const pg = new RoundedBoxGeometry(4.6, 4.6, 4.6, 3, 0.25)
    const pm = new THREE.MeshStandardMaterial({ color: '#1B2228', roughness: 0.6 })
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(pg, pm)
      m.castShadow = m.receiveShadow = true
      d.g.add(m)
      this.punkty.push(m)
    }
    this.g.position.set(...TK)
    d.g.add(this.g)
    this.ukryj()
  }
  ukryj() {
    this.g.visible = this.dane.visible = false
    for (const m of this.punkty) m.visible = false
  }
  private A = new THREE.Quaternion()
  private Z = new THREE.Quaternion()
  /** stan pojemnika w chwili t filmu; tylkoWsrodku = bez klocków leżących na podłodze (po pełnym przejściu) */
  postaw(t: number, o: { szer?: number; zolte?: number; wsrodku?: boolean } = {}) {
    const { szer = TW, zolte = 0, wsrodku = false } = o
    this.g.visible = true
    const p = szer - ETY
    this.pus.visible = p > 0.03
    this.pus.scale.x = Math.max(0.01, p)
    this.pus.position.set(-TW / 2 + ETY + p / 2, DNO + POLE_H / 2, 0)
    this.pusT.repeat.set(p / 3.4, POLE_H / 3.4)
    this.pusM.color.set(BIEL).lerp(new THREE.Color(ZOLTE), zolte)
    for (const z of this.kl) {
      const { kl, m } = z
      m.visible = t >= z.od && t < z.doo
      if (!m.visible) continue
      const n = kl.length / 8
      let [a, b] = [0, n - 1]
      while (b - a > 1) {
        const s = (a + b) >> 1
        if (kl[s * 8] <= t) a = s
        else b = s
      }
      if (n === 1) b = a
      const x = b === a ? 0 : clamp01((t - kl[a * 8]) / (kl[b * 8] - kl[a * 8]))
      const [i, j] = [a * 8, b * 8]
      m.position.set(lerp(kl[i + 1], kl[j + 1], x), lerp(kl[i + 2], kl[j + 2], x), lerp(kl[i + 3], kl[j + 3], x))
      this.A.set(kl[i + 4], kl[i + 5], kl[i + 6], kl[i + 7])
      this.Z.set(kl[j + 4], kl[j + 5], kl[j + 6], kl[j + 7])
      m.quaternion.copy(this.A).slerp(this.Z, x)
      if (wsrodku && (Math.abs(m.position.x) > TW / 2 + 0.4 || Math.abs(m.position.z) > TG / 2 + 0.4)) m.visible = false
    }
  }
}
const POJ = new WeakMap<Drukarka, Pojemnik>()
const pojemnik = (d: Drukarka) => {
  let p = POJ.get(d)
  if (!p) {
    const n = (p = new Pojemnik(d))
    d.poZeruj.push(() => n.ukryj())
    POJ.set(d, p)
  }
  return p
}

// ───────────────────────── klocki zalewają kadr ─────────────────────────

const los = (i: number, j: number) => {
  const x = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453
  return x - Math.floor(x)
}
/** ściana klocków tuż przed kamerą: dwie warstwy na zakład, więc zakrywa cały obraz; stoi względem kamery, nie sceny */
class Sciana {
  g = new THREE.Group()
  private m: { q: THREE.Mesh; x: number; y: number; r: number; n: number }[] = []
  constructor(d: Drukarka) {
    const T = (['grafika', 'czcionka', 'format', 'obraz'] as const).map((r) =>
      [1.25, 1.9].map((pr) => {
        const [w, h] = [300 * pr, 300]
        const p = plotno(w, h)
        const c = p.getContext('2d')!
        sciana(c, r, 0, 0, w, h)
        c.strokeStyle = 'rgba(10,20,28,.42)'
        c.lineWidth = 9
        c.strokeRect(0, 0, w, h)
        return new THREE.MeshBasicMaterial({ map: tekstura(p), toneMapped: false })
      })
    )
    // jednostka: wysokość kadru = 1
    const RZ = 5
    const h = 1.06 / RZ
    let n = 0
    for (const wars of [0, 1])
      for (let r = 0; r < RZ; r++) {
        let x = -0.98 - 0.13 * los(r, 3 + wars)
        while (x < 0.98) {
          const s = los(n, 5) < 0.5 ? 0 : 1
          const w = h * [1.25, 1.9][s]
          const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), T[Math.floor(los(n, 9) * 4) % 4][s])
          q.position.z = wars ? 0.01 : 0
          q.renderOrder = 20 + wars
          this.g.add(q)
          this.m.push({ q, x: x + w / 2, y: -0.53 + h * (r + 0.5) + (wars ? 0 : 0.03), r, n })
          x += w
          n++
        }
      }
    d.g.add(this.g)
    this.g.visible = false
  }
  /** spadają od a, cały kadr zakryty od a + 0,5, odpadają od c */
  ustaw(t: number, c: Kadr, a: number, z: number) {
    if (t < a - 0.02 || t > z + 0.56) return
    this.g.visible = true
    const D = 22
    const h = 2 * D * Math.tan(((c.fov ?? 28) * Math.PI) / 360)
    const K = new THREE.PerspectiveCamera()
    K.position.set(...c.poz)
    K.up.set(...(c.gora ?? [0, 1, 0]))
    K.lookAt(new THREE.Vector3(...c.cel))
    this.g.quaternion.copy(K.quaternion)
    this.g.position.copy(K.position).add(new THREE.Vector3(0, -(c.dy ?? 0) * h, -D).applyQuaternion(K.quaternion))
    this.g.scale.setScalar(h)
    for (const { q, x, y, r, n } of this.m) {
      const s = a + 0.055 * r + 0.07 * los(n, 1)
      const we = k(t, s, s + 0.24, IN)
      const e = z + 0.045 * r + 0.06 * los(n, 2)
      const wy = k(t, e, e + 0.32, IN)
      q.position.x = x
      q.position.y = y + 1.35 * (1 - we) + 0.018 * Math.abs(drga(t, s + 0.24, 5, 12)) - 1.5 * wy
      q.rotation.z = 0.22 * (los(n, 4) - 0.5) * (1 - we) + 0.5 * (los(n, 6) - 0.5) * wy
      q.visible = we > 0 && wy < 1
    }
  }
}
const SCI = new WeakMap<Drukarka, Sciana>()
const zalew = (d: Drukarka, t: number, c: Kadr, a: number, z: number) => {
  let s = SCI.get(d)
  if (!s) {
    const n = (s = new Sciana(d))
    d.poZeruj.push(() => (n.g.visible = false))
    SCI.set(d, s)
  }
  s.ustaw(t, c, a, z)
}

/** Przejście: nowa scena spada z góry klockami, które układają się od dołu kadru. */
type Pole = { x: number; w: number; y: number; h: number; s: number }
const POLA: Pole[] = (() => {
  const P: Pole[] = []
  let x = 0
  for (let i = 0; x < 1920; i++) {
    const w = Math.min(1920 - x, [250, 190, 290, 220, 310, 180, 270, 210][i % 8])
    let y = 1080
    for (let j = 0; y > 0; j++) {
      const h = Math.min(y, [230, 300, 180, 260, 210, 330][(i * 5 + j * 2) % 6])
      y -= h
      P.push({ x, w, y, h, s: 0.13 * j + 0.16 * los(i, 7) + 0.05 * los(j, i) })
    }
    x += w
  }
  const M = Math.max(...P.map((p) => p.s))
  return P.map((p) => ({ ...p, s: p.s / M }))
})()
const SPAD = 0.34 // część przejścia, przez którą spada jeden klocek
const gdzie = (t: number, a: number, dl: number) => POLA.map((p) => ({ ...p, yy: lerp(-p.h - 40, p.y, k((t - a) / dl, p.s * (1 - SPAD), p.s * (1 - SPAD) + SPAD, IN)) }))
const klockami = (B: Budowa, a: number, dl = 0.52): Ujecie['sc'] => {
  B.N.push({
    od: a,
    doo: a + dl + 0.12,
    el: (t) => (
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, a + dl - 0.06, a + dl + 0.1) }}>
        {gdzie(t, a, dl).map((p, i) => p.yy > -p.h && <rect key={i} x={p.x} y={p.yy} width={p.w} height={p.h} fill="none" stroke={CIEM} strokeWidth={5} strokeOpacity={0.55} />)}
      </svg>
    ),
  })
  B.dz('kaseta', a + 0.3 * dl, 0.5)
  B.dz('uderzenie', a + 0.92 * dl, 0.55)
  return (t) => {
    if (t >= a + dl) return null
    const s = gdzie(t, a, dl).filter((p) => p.yy > -p.h).map((p) => `M${p.x} ${p.yy.toFixed(1)}h${p.w}v${p.h}h${-p.w}Z`).join('')
    return s || 'M0 0Z'
  }
}

// ───────────────────────── nakładki ─────────────────────────

/** ekran drukarki wychodzi z panelu (kadr skad), stoi w miejscu X, Y, W i zjeżdża w lewo albo wraca na panel */
const ekranObok = (B: Budowa, q: { a: number; b: number; lcd: (t: number) => StanLcd; skad: (t: number) => Kadr; x: number; y: number; w: number; powrot?: (t: number) => Kadr; /** od tej chwili treść przeskakuje bez odświeżania (licznik) */ staly?: number }) => {
  const { a, b, lcd, skad, x, y, w, powrot, staly } = q
  B.N.push({
    od: a,
    doo: b + (powrot ? 0.2 : 0),
    el: (t) => {
      const we = k(t, a, a + 0.54, IOQ)
      const wy = k(t, b - 0.5, b, powrot ? IO : IN)
      const stoi = prostokat(x - (powrot ? 0 : (w + x + 90) * wy), y + 5 * Math.sin(t * 1.3), w)
      const p = powrot && wy > 0 ? mieszR(stoi, naPanelu(powrot(t)), wy) : mieszR(naPanelu(skad(t)), stoi, we)
      const { st, u } = staly && t > staly ? { st: lcd(t), u: 1 } : swiezo(lcd, t)
      return <Lcd s={lcd(t)} stary={u < 1 ? st : undefined} u={u} p={p} ram={powrot && wy > 0 ? 1 - wy : we} kryc={powrot ? 1 - k(t, b + 0.02, b + 0.18, (v) => v) : 1} />
    },
  })
  B.dz('wysun', a + 0.16, 0.7)
  B.dz('wysun', b - 0.26, 0.5)
}
/** linia wymiarowa pod pojemnikiem: od punktu a do b (świat), podpis na płytce pod nią */
const Wymiar: React.FC<{ kadr: Kadr; a: V3; b: V3; tx: string; we: number; wy?: number; kol?: string }> = ({ kadr, a, b, tx, we, wy = 0, kol = TUSZ }) => {
  if (we <= 0.001 || wy >= 1) return null
  const [x0, y0] = naEkran(kadr, a)
  const [xe, ye] = naEkran(kadr, b)
  const [x1, y1] = [lerp(x0, xe, we), lerp(y0, ye, we)]
  const L = (c: string, g: number) => (
    <g stroke={c} strokeWidth={g} strokeLinecap="round">
      <line x1={x0} y1={y0} x2={x1} y2={y1} />
      <line x1={x0} y1={y0 - 20} x2={x0} y2={y0 + 20} />
      <line x1={x1} y1={y1 - 20} x2={x1} y2={y1 + 20} />
    </g>
  )
  return (
    <div style={{ opacity: clamp01(we * 6) * (1 - wy), fontFamily: FONT }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        {L(BIEL, 15)}
        {L(kol, 7)}
      </svg>
      <div style={{ position: 'absolute', left: (x0 + x1) / 2, top: (y0 + y1) / 2 + 60, transform: 'translate(-50%,-50%)', background: BIEL, color: TUSZ, borderRadius: 18, padding: '8px 26px 12px', fontSize: 50, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.1, whiteSpace: 'pre' }}>{tx}</div>
    </div>
  )
}
/** kontur pojemnika, którego nie ma: same przerywane krawędzie */
const Kontur: React.FC<{ kadr: Kadr; x: number; u: number; wy: number }> = ({ kadr, x, u, wy }) => {
  const P = (a: number, b: number, c: number) => naEkran(kadr, [x + (a * (TW + 1.2)) / 2, b * RANT, TK[2] + (c * (TG + 1.2)) / 2])
  const E: [number, number][][] = []
  for (const c of [-1, 1]) {
    E.push([P(-1, 0, c), P(1, 0, c)], [P(-1, 1, c), P(1, 1, c)])
    for (const a of [-1, 1]) E.push([P(a, 0, c), P(a, 1, c)])
  }
  for (const a of [-1, 1]) for (const b of [0, 1]) E.push([P(a, b, -1), P(a, b, 1)])
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: clamp01(u * 4) * (1 - wy) }}>
      {E.map(([p, q], i) => <line key={i} x1={p[0]} y1={p[1]} x2={lerp(p[0], q[0], u)} y2={lerp(p[1], q[1], u)} stroke={SZKLO} strokeWidth={7} strokeLinecap="round" strokeDasharray="20 18" />)}
    </svg>
  )
}

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED } = H
  const { DP, ED } = kadry200(H)
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  const ERR = (b: string): StanLcd => ({ ramka: ['OUT OF MEMORY', b] })

  // ───── chwile ─────
  const kmk = T(1, 'komunikat') + 0.05
  const ALARM = T(1, 'out') - 0.1
  const ZAL = T(2, 'pamięci') + 0.02 // klocki zalewają kadr
  const ODS = ZAL + 0.56 // kadr cały zakryty: tu zmienia się scena
  const [gra, forT, obr] = [T(2, 'grafiki'), T(2, 'formatu'), T(2, 'obrazu')]
  const sze = T(3, 'szerokość')
  const cal = T(3, 'całą')
  const zaj = T(3, 'zajmuje')
  const SA = T(5, 'to', 2)
  const SB = SA + 0.85 // 832 → 400
  const MOC = s8 + 0.5
  const got = T(8, 'gotowe')
  const WR = T(9, 'wraca') - 0.1
  const zgl = T(9, 'zgłoś')
  const X3 = s3 - 0.06
  const X4 = s4 - 0.1
  const X5 = s5 - 0.06
  const X5B = T(5, 'etykieta') - 0.3
  const X8 = s8 - 0.12

  const szer = (t: number) => lerp(TW, ETY, clamp01((t - SA) / (SB - SA)))

  // ───── stan drukarki ─────
  const lcd = (t: number): StanLcd => (t < kmk ? RDY : t < forT - 0.04 ? ERR('STORING GRAPHIC') : t < obr - 0.04 ? ERR('STORING FORMAT') : t < MOC ? ERR('STORING BITMAP') : t < WR ? RDY : BLEDY.pamiec.lcd)
  const DR = T(8, 'jeszcze') + 0.02
  const stan = (d: Drukarka, t: number) => {
    const zle = (t >= kmk && t < MOC) || t >= WR
    panel(d, zle ? BLEDY.pamiec.st(t) : GOTOWA)
    d.lcd(lcd(t))
    const p = t < DR ? 0 : bieg(t, DR, DR + 0.85, 5.7)
    d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: t < DR ? 'puste' : 'druk', ugiecie: 0.6 })
    d.dod.zasilanie(0, { poz: [-270, 0.4, -70], obrY: Math.PI / 2 }, [[-9.5, 0.6, -38], [-26, 0.4, -50], [-80, 0.4, -62]])
    d.dod.wtykSc.visible = false
  }
  /** cień obejmuje drukarkę razem z pojemnikiem */
  const cn = (c: Kadr) => {
    const x = k(odl(c), 26, 92, (v) => v)
    return { cienR: lerp(13, 74, x), cienCel: lerp3(c.cel, [Math.max(20, c.cel[0]), 12, 2], x) }
  }
  type Kol = 'j' | 'r' | 'z'
  const swiatlo = (kol: Kol, c: Kadr) => (kol === 'r' ? czerwono(cn(c)) : kol === 'z' ? zalane(ZIEL, cn(c)) : jasno(cn(c)))

  // ═════ 1. Klocki sypią się do pojemnika i przechodzą przez krawędź; komunikat, czerwone zalanie z diody ═════
  const K1: Kl[] = [
    { t: 0, az: 7, el: 7, d: 122, cel: [14, 18.4, 0], fov: 28 },
    { t: T(1, 'pokazuje') - 0.1, az: 10, el: 8, d: 114, cel: [15, 18.2, 1], fov: 28 },
    { t: kmk + 0.12, az: -6, el: 5, d: 27, cel: [ED[0] + 0.6, ED[1] - 0.2, ED[2]], fov: 28 },
    { t: ALARM, az: -4, el: 5, d: 24, cel: [ED[0] + 0.6, ED[1] - 0.2, ED[2]], fov: 28 },
    { t: ALARM + 0.52, az: 5, el: 6, d: 118, cel: [14, 20.4, 0], fov: 28 },
    { t: s2 + 0.42, az: 7, el: 7, d: 112, cel: [15, 20.2, 1], fov: 28 },
    { t: T(2, 'zabrakło') + 0.2, az: 12, el: 12, d: 80, cel: [25, 19.6, 4], fov: 28 },
    { t: ODS + 0.1, az: 14, el: 14, d: 68, cel: [28, 19.4, 5], fov: 28 },
  ]
  const r0 = lot(0.8, K1, { dryf: 0 })
  const przes = (c: Kadr, dx: number): Kadr => ({ ...c, poz: [c.poz[0] + dx, c.poz[1], c.poz[2]], cel: [c.cel[0] + dx, c.cel[1], c.cel[2]] })
  const w1 = haslo({ tx: H.w, ref: przes(r0, -28), gora: GORA200, szer: 0.5 })
  const w2 = haslo({ tx: 'OUT OF MEMORY', ref: lot(ALARM + 0.7, K1, { dryf: 0 }), gora: GORA200, szer: 0.84 })
  const p1 = (kol: Kol): Poza => (d, t) => {
    const c = lot(t, K1, { dryf: 0.5 })
    stan(d, t)
    pojemnik(d).postaw(t)
    if (kol === 'j') w1(d, c, 1 - k(t, T(1, 'pokazuje') - 0.24, T(1, 'pokazuje') - 0.08), TUSZ)
    else w2(d, c, oknoSlowa(t, ALARM + 0.42, s2 + 0.46), BIEL, { dy: -0.9 * (1 - k(t, ALARM + 0.42, ALARM + 0.68, OUT)) })
    zalew(d, t, c, ZAL, ODS + 0.04)
    return { kadr: c, ust: swiatlo(kol, c) }
  }
  B.ujecie({ od: 0, poza: p1('j') })
  B.ujecie({ od: ALARM, doo: ODS, krag: { p: LED(0), dl: 0.36 }, poza: p1('r') })
  B.dz('szum', 0.3, 0.4)
  for (const [t, g] of [[0.32, 0.6], [0.75, 0.6], [1.2, 0.75], [1.62, 0.7], [2.05, 0.8]]) B.dz('kaseta', t, g)
  for (const [t, g] of [[1.0, 0.7], [1.45, 0.8], [1.9, 0.8]]) B.dz('uderzenie', t, g)
  B.dz('szum', kmk - 0.2, 0.45)
  B.dz('lampka', kmk + 0.02, 0.8)
  B.dz('lampka', ALARM, 1)
  B.dz('uderzenie', ALARM + 0.44, 1)

  // ═════ 2. Zabrakło pamięci: klocki zalewają cały kadr; za nimi ekran i trzy klocki, które się nie mieszczą ═════
  B.podpis('pamięć drukarki', wTk(1, RANT + 0.2), T(2, 'zabrakło') - 0.1, ZAL - 0.02, -330, -70)
  for (const [t, g] of [[4.9, 0.7], [5.3, 0.8], [5.6, 0.7]]) B.dz('kaseta', t, g)
  B.dz('uderzenie', ZAL + 0.26, 0.9)
  B.dz('kaseta', ZAL + 0.36, 0.9)
  B.dz('uderzenie', ZAL + 0.48, 1)
  B.dz('szum', ODS + 0.12, 0.6)
  const K2: Kl[] = [
    { t: ODS - 0.1, az: 15, el: 13, d: 72, cel: [30, 18, 5], fov: 28 },
    { t: gra - 0.3, az: 8, el: 11, d: 69, cel: [31, 18.4, 5], fov: 28 },
    { t: s3 + 0.5, az: 1, el: 10, d: 65, cel: [31.6, 18.2, 5], fov: 28 },
  ]
  const kam2 = (t: number) => wBok(lot(t, K2, { dryf: 0.5 }), 0.2)
  const p2: Poza = (d, t) => {
    const c = kam2(t)
    stan(d, t)
    pojemnik(d).postaw(t)
    zalew(d, t, c, ZAL, ODS + 0.04)
    return { kadr: c, ust: jasno(cn(c)) }
  }
  B.ujecie({ od: ODS, poza: p2 })
  const [EX, EY, EW] = [84, 236, 720]
  const eS = EW / LCD_W
  const ekOd = ODS + 0.26
  ekranObok(B, { a: ekOd, b: s3 - 0.02, lcd, skad: kam2, x: EX, y: EY, w: EW })
  const wie = T(2, 'drugi') - 0.02
  B.N.push({
    od: wie,
    doo: s3 - 0.4,
    el: (t) => {
      const im = [gra, forT, obr].reduce((s, a) => s + 0.035 * impuls(t, a - 0.05, 0.28), 0)
      const s = 1 + im
      const [w, h] = [416 * eS * s * k(t, wie, wie + 0.2, OUT), 42 * eS * s]
      const [cx, cy] = [EX + 254 * eS, EY + 155.4 * eS + 5 * Math.sin(t * 1.3)]
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, mixBlendMode: 'multiply', opacity: 1 - k(t, s3 - 0.54, s3 - 0.42) }}>
          <rect x={cx - (416 * eS * s) / 2} y={cy - h / 2} width={w} height={h} rx={10} fill="#FFDC5E" />
        </svg>
      )
    },
  })
  const POD = { x: EX + EW / 2, y: EY + (EW * 314) / 508 + 84, rozm: 56 }
  B.napis('czego nie zapisała', T(2, 'czego') - 0.04, gra - 0.12, POD)
  B.napis('grafika', gra, forT - 0.12, POD)
  B.napis('format', forT + 0.04, obr - 0.12, POD)
  B.napis('obraz etykiety', obr + 0.04, s3 - 0.12, POD)
  B.dz('klik', wie + 0.04, 0.6)
  for (const a of [gra, forT, obr]) {
    B.dz('kaseta', a, 0.9)
    B.dz('uderzenie', a + 0.5, 0.6)
  }

  // ═════ 3. Na dnie leży pole druku: szerokość całej głowicy, a połowa jest pusta ═════
  const K3: Kl[] = [
    { t: X3, az: 17, el: 9, d: 58, cel: [31, 10.6, 8], fov: 28 },
    { t: sze + 0.2, az: 9, el: 7, d: 48, cel: [31, 7.4, 9], fov: 28 },
    { t: cal + 0.2, az: 0, el: 6, d: 46, cel: [31, 7, 9], fov: 28 },
    { t: s4 + 0.4, az: -9, el: 6, d: 44, cel: [31.4, 6.7, 9], fov: 28 },
  ]
  const p3: Poza = (d, t) => {
    const c = lot(t, K3, { dryf: 0.5 })
    stan(d, t)
    pojemnik(d).postaw(t, { wsrodku: true, zolte: 0.9 * k(t, zaj - 0.04, zaj + 0.2) })
    return { kadr: c, ust: jasno(cn(c)) }
  }
  B.ujecie({ od: X3, sc: klockami(B, X3), poza: p3 })
  const wy3 = (t: number) => k(t, s4 - 0.26, s4 - 0.12)
  B.N.push({
    od: sze,
    doo: s4,
    poza: p3,
    el: (t, c) => {
      const pol = ETY / TW
      const we = lerp(pol * k(t, sze, sze + 0.5, OUT), 1, k(t, cal - 0.3, cal + 0.34, IOQ))
      return <Wymiar kadr={c} a={wTk(0, -0.9)} b={wTk(TW, -0.9)} tx={t < cal - 0.06 ? 'szerokość druku' : 'cała głowica'} we={we} wy={wy3(t)} />
    },
  })
  B.podpis('puste pole', wTk(ETY + 5.6, DNO + 6.2), zaj - 0.02, s4 - 0.24, 330, -150)
  B.dz('nasun', sze + 0.1, 0.6)
  B.dz('wysun', cal, 0.7)
  B.dz('klik', cal + 0.32, 0.8)
  B.dz('lampka', zaj, 0.7)

  // ═════ 4. Menu: lewy przycisk, ustawienia, szerokość druku ═════
  const ust = T(4, 'ustawienia')
  const zna = T(4, 'znajdź')
  const KR: { t: number; kl: number; lcd: StanLcd }[] = [
    { t: T(4, 'lewy') + 0.14, kl: KL.lewy, lcd: { menu: 0 } },
    { t: ust + 0.12, kl: KL.ok, lcd: poz('DARKNESS', '10.0') },
    ...[poz('PRINT SPEED', '6.0'), poz('MEDIA TYPE', 'GAP/NOTCH'), poz('PRINT METHOD', 'THERMAL TRANS'), poz('TEAR OFF', '+000'), poz('PRINT WIDTH', '832')].map((l, i) => ({ t: lerp(zna - 0.02, T(4, 'szerokość') + 0.08, i / 4), kl: KL.wPrawo as number, lcd: l })),
  ]
  const K4: Kl[] = [
    { t: X4, az: -9, el: 5, d: DP * 1.04, cel: [-8.05, 19.1, 21.4], fov: 28 },
    { t: lerp(s4, s5, 0.5), az: 0, el: 5, d: DP * 0.98, cel: [-8.05, 19.1, 21.4], fov: 28 },
    { t: s5 + 0.5, az: 7, el: 5, d: DP, cel: [-8.05, 19.1, 21.4], fov: 28 },
  ]
  const kam4 = (t: number) => wBok(lot(t, K4, { dryf: 0.5 }), 0.23)
  const lcd4 = (t: number): StanLcd => {
    if (t >= SA) return poz('PRINT WIDTH', String(naPkt(szer(t))))
    let s: StanLcd = lcd(s4)
    for (const z of KR) if (t >= z.t + 0.07) s = z.lcd
    return s
  }
  const p4: Poza = (d, t) => {
    stan(d, t)
    d.lcd(lcd4(t))
    for (const z of KR) if (Math.abs(t - z.t) < 0.5) d.wcisnij(z.kl, wcis(t, z.t))
    const c = kam4(t)
    return { kadr: c, ust: jasno(cn(c)) }
  }
  B.ujecie({ od: X4, sc: klockami(B, X4), poza: p4 })
  const [MX, MY, MW] = [96, 270, 800]
  const ek5 = SB + 0.86
  ekranObok(B, { a: X4 + 0.46, b: ek5, lcd: lcd4, skad: kam4, x: MX, y: MY, w: MW, staly: SA - 0.1 })
  for (const z of KR) {
    B.R.push({ i: z.kl, od: z.t - 0.08, doo: z.t + 0.12, poza: p4 })
    B.dz('dotyk', z.t, 0.9)
    B.dz('klik', z.t + 0.02, 0.6)
  }
  const NAD = { x: MX + MW / 2, y: MY - 136, rozm: 56 }
  B.napis('ustawienia', ust, zna - 0.12, NAD)
  B.napis('szerokość druku', T(4, 'szerokość') + 0.04, T(5, 'punktach') - 0.14, NAD)

  // ═════ 5. Osiem punktów to milimetr; 400 punktów: puste pole znika, stos opada ═════
  const X0 = 160 // pusta podłoga z boku: tu stają punkty głowicy
  const RAZ = 5.05
  const PKT = Array.from({ length: 8 }, (_, i) => (i ? lerp(T(5, 'osiem') + 0.02, T(5, 'jeden') - 0.16, (i - 1) / 6) : T(5, 'punktach') + 0.02))
  const xP = (i: number) => X0 + (i - 3.5) * RAZ
  const K5: Kl[] = [
    { t: X5, az: -14, el: 13, d: 100, cel: [X0 - 6, 12, 0], fov: 28 },
    { t: T(5, 'osiem'), az: -6, el: 11, d: 108, cel: [X0, 11.4, 0], fov: 28 },
    { t: X5B + 0.5, az: 3, el: 10, d: 105, cel: [X0, 11, 0], fov: 28 },
  ]
  const kam5 = (t: number) => wBok(lot(t, K5, { dryf: 0.5 }), 0.245)
  const p5: Poza = (d, t) => {
    stan(d, t)
    pojemnik(d).punkty.forEach((m, i) => {
      const a = PKT[i]
      const dt = t - (a - 0.2)
      if (dt < 0) return
      m.visible = true
      m.position.set(xP(i), 2.32 + (t < a ? 46 * (1 - (dt / 0.2) ** 2) : 1.5 * Math.abs(Math.sin((t - a) * 13)) * Math.exp(-(t - a) * 10)), 0)
    })
    const c = kam5(t)
    return { kadr: c, ust: jasno({ cienR: 34, cienCel: [X0, 4, 0] }) }
  }
  B.ujecie({ od: X5, sc: klockami(B, X5), poza: p5 })
  const jed = T(5, 'jeden')
  B.podpis('1 punkt', [xP(0), 4.7, 2], PKT[0] + 0.1, T(5, 'dwieście') - 0.1, 60, -210)
  B.napis('203 dpi', T(5, 'dwieście') - 0.02, X5B - 0.04, { x: 1420 })
  B.N.push({ od: jed - 0.1, doo: X5B + 0.1, poza: p5, el: (t, c) => <Wymiar kadr={c} a={[xP(0) - 2.3, -1.6, 2.4]} b={[xP(7) + 2.3, -1.6, 2.4]} tx="1 mm" we={k(t, jed - 0.08, jed + 0.34, OUT)} wy={k(t, X5B - 0.1, X5B)} /> })
  PKT.forEach((a, i) => B.dz(i ? 'klik' : 'uderzenie', a, 0.7))
  B.dz('klik', jed + 0.3, 0.8)

  const K5B: Kl[] = [
    { t: X5B, az: 10, el: 10, d: 70, cel: [31, 11.4, 8], fov: 28 },
    { t: SA, az: 4, el: 8, d: 67, cel: [31, 10.8, 8], fov: 28 },
    { t: ek5 - 0.3, az: 2, el: 9, d: 69, cel: [31, 11.4, 7], fov: 28 },
    { t: s6 + 0.5, az: 9, el: 10, d: 92, cel: [22, 16.8, 3], fov: 28 },
    { t: T(6, 'mniej') - 0.1, az: 11, el: 11, d: 88, cel: [22.6, 15.8, 3], fov: 28 },
    { t: T(6, 'czcionek') + 0.4, az: 15, el: 12, d: 85, cel: [23.4, 15.2, 3], fov: 28 },
    // komputer i pamięć, której drukarka nie ma
    { t: s7 + 0.6, az: 3, el: 9, d: 138, cel: [58, 19, 0], fov: 28 },
    { t: T(7, 'pamięci'), az: 1, el: 9, d: 130, cel: [60, 18.4, 0], fov: 28 },
    { t: s8 + 0.4, az: -3, el: 9, d: 124, cel: [60, 18, 0], fov: 28 },
  ]
  const kam5B = (t: number) => wBok(lot(t, K5B, { dryf: 0.5 }), 0.2 * (1 - k(t, ek5 - 0.4, s6 + 0.4, IO)))
  const MON: V3 = [101, 0, -2]
  const MA = -0.2
  const M = monitorOkien(MON, MA)
  const XK = 63 // kontur pamięci, której nie ma
  // klocek z danymi: z ekranu nad kontur, przez środek na podłogę i poza kadr
  const WYL = T(7, 'zapisuje') - 0.02
  const NADK = T(7, 'pamięci') + 0.06
  const UP = T(7, 'której') + 0.12
  const danePoz = (t: number): { p: V3; r: V3; s: number } | null => {
    if (t < WYL) return null
    const a = M.p(900, 520)
    const b: V3 = [XK, 32.5, TK[2]]
    if (t < NADK) {
      const u = k(t, WYL, NADK, IOQ)
      return { p: [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + 1.5 * Math.sin(Math.PI * u), lerp(a[2], b[2], u) + 14 * Math.sin(Math.PI * u)], r: [0, 0.4 * Math.sin(Math.PI * u), 0], s: lerp(0.12, 1, k(u, 0, 0.6, OUT)) }
    }
    const F0 = NADK + 0.1
    if (t < UP) return { p: [XK, lerp(32.5, 2.35, clamp01((t - F0) / (UP - F0)) ** 2), TK[2]], r: [0, 0, 0], s: 1 }
    // odbija się od podłogi i wyjeżdża do przodu: nic go nie zatrzymuje
    const v = t - UP
    return { p: [XK + 7 * v, 2.35 + 5.5 * Math.abs(Math.sin(v * 7.2)) * Math.exp(-v * 3), TK[2] + 96 * v * v], r: [2.2 * v * v, 0.5 * v, 0], s: 1 }
  }
  const p5B: Poza = (d, t) => {
    const c = kam5B(t)
    stan(d, t)
    const p = pojemnik(d)
    p.postaw(t, { wsrodku: t < s6, szer: szer(t), zolte: 0.9 * (1 - k(t, SB, SB + 0.1)) })
    // monitor wjeżdża z prawej razem z ruchem kamery; wcześniej w kadrze byłby sam jego cień
    const [m0, m1] = [T(6, 'czcionek') + 0.36, s7 + 0.62]
    if (t > m0) d.op.pokazMonitor([MON[0] + 80 * (1 - k(t, m0, m1, OUT)), MON[1], MON[2]], MA, { warstwy: [warstwa('druk-zt230', DRUK)] })
    const q = t > s7 ? danePoz(t) : null
    if (q) {
      p.dane.visible = true
      p.dane.position.set(...q.p)
      p.dane.rotation.set(...q.r)
      p.dane.scale.setScalar(q.s)
    }
    return { kadr: c, ust: jasno(cn(c)) }
  }
  B.ujecie({ od: X5B, sc: klockami(B, X5B), poza: p5B })
  const pie = T(5, 'pięć')
  B.N.push({ od: T(5, 'szeroka'), doo: ek5, poza: p5B, el: (t, c) => <Wymiar kadr={c} a={wTk(0, -1.1)} b={wTk(ETY, -1.1)} tx="5 cm" we={k(t, T(5, 'szeroka') + 0.04, pie + 0.1, OUT)} wy={k(t, ek5 - 0.4, ek5 - 0.26)} /> })
  B.napis('400 punktów', T(5, 'czterysta') - 0.02, ek5 - 0.42, NAD)
  B.dz('nasun', pie, 0.6)
  B.dz('licznik', SA + 0.1, 0.8)
  B.dz('szum', SA + 0.2, 0.6)
  for (const [t, g] of [[SB - 0.2, 0.7], [SB + 0.05, 0.9], [SB + 0.3, 0.7]]) B.dz('kaseta', t, g)

  // ═════ 6. Mniejszy projekt etykiety: z pojemnika wylatują grafiki i czcionki ═════
  const [grf, czc] = [T(6, 'grafik'), T(6, 'czcionek')]
  const LEW = { x: 560 }
  B.napis('mniejszy projekt etykiety', T(6, 'projekt') - 0.04, T(6, 'mniej') - 0.14, LEW)
  B.napis('mniej dużych grafik', T(6, 'mniej') - 0.02, czc - 0.16, LEW)
  B.napis('mniej czcionek', czc - 0.02, s7 - 0.06, LEW)
  for (const a of [32.5, 32.72, 33.5, 33.8, 34.1, 34.58, 34.84, 35.1]) B.dz('powietrze', a + 0.14, 0.7)
  B.dz('kaseta', grf + 0.4, 0.5)

  // ═════ 7. Program zapisuje dane w pamięci, której drukarka nie ma ═════
  B.napis('program w komputerze', T(7, 'program') - 0.06, NADK - 0.12)
  B.napis('pamięć, której drukarka nie ma', NADK + 0.02, X8 + 0.1)
  B.N.push({ od: s7 + 0.3, doo: s8 + 0.1, poza: p5B, el: (t, c) => <Kontur kadr={c} x={XK} u={k(t, s7 + 0.3, T(7, 'program') + 0.3, OUT)} wy={k(t, X8 + 0.0, X8 + 0.16)} /> })
  B.dz('szum', s7 + 0.3, 0.5)
  B.dz('wysun', WYL + 0.2, 0.8)
  B.dz('uderzenie', UP, 1)
  B.dz('kaseta', UP + 0.44, 0.5)

  // ═════ 8. Etykieta jeszcze raz: zielone zalanie, komunikat zniknął, wszystko mieści się z zapasem ═════
  const K8: Kl[] = [
    { t: X8, az: -2, el: 7, d: 116, cel: [3, 19.4, 0], fov: 28 },
    { t: T(8, 'komunikat') + 0.3, az: 4, el: 7, d: 111, cel: [1.5, 19.6, 0], fov: 28 },
    { t: got, az: 7, el: 6, d: 114, cel: [12, 20.2, 0], fov: 28 },
    { t: s9 + 0.05, az: 9, el: 7, d: 112, cel: [13, 20, 0], fov: 28 },
    { t: zgl + 0.4, az: 13, el: 12, d: 78, cel: [26, 19.4, 3], fov: 28 },
  ]
  const kam8 = (t: number) => lot(t, K8, { dryf: 0.5 })
  const w3 = haslo({ tx: 'GOTOWE', ref: lot(got + 0.2, K8, { dryf: 0 }), gora: GORA200, szer: 0.6 })
  const p8 = (kol: Kol): Poza => (d, t) => {
    const c = kam8(t)
    stan(d, t)
    pojemnik(d).postaw(t, { szer: ETY, wsrodku: t < s9 - 0.3 })
    if (kol === 'z') w3(d, c, oknoSlowa(t, got - 0.08, s9 - 0.02), BIEL, { dy: -0.9 * (1 - k(t, got - 0.08, got + 0.2, OUT)) })
    return { kadr: c, ust: swiatlo(kol, c) }
  }
  B.ujecie({ od: X8, sc: klockami(B, X8), poza: p8('j') })
  B.ujecie({ od: MOC, krag: { p: LED(0), dl: 0.42 }, poza: p8('z') })
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.06, 1)
  B.dz('kaseta', 40.3, 0.7)
  B.dz('kaseta', 40.56, 0.8)
  B.dz('druk', DR, 0.5, { dl: 0.85 })
  const kom = T(8, 'komunikat')
  ekranObok(B, { a: kom - 0.5, b: got - 0.14, lcd: () => RDY, skad: kam8, powrot: kam8, x: 48, y: 230, w: 460 })
  B.napis('komunikat zniknął', kom - 0.1, got - 0.46, { x: 278, y: 230 + (460 * 314) / 508 + 40, rozm: 50 })
  B.dz('uderzenie', got - 0.06, 0.9)

  // ═════ 9. Komunikat wraca: pojemnik znowu się przelewa ═════
  B.ujecie({ od: WR, krag: { p: LED(0), dl: 0.36 }, poza: p8('r') })
  B.napis('komunikat wraca', T(9, 'komunikat') - 0.02, zgl - 0.1)
  B.dz('lampka', WR, 0.9)
  for (const [t, g] of [[43.75, 0.6], [44.0, 0.7], [44.3, 0.8], [44.6, 0.8]]) B.dz('kaseta', t, g)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: wTk(TW / 2, RANT + 2, 0) })
  return q
}

export const Zt230BrakPamieci = utworzFilm('ZT230', film, ['druk-zt230'])

// ───────────────────────── symulacja ─────────────────────────

/** klocki: rodzaj, od, do (sekundy filmu), liczba klatek */
const LISTA = 'G,-99,99,15;F,-99,99,27;C,-99,99,29;G,-99,99,47;c,-99,36.2,46;F,-99,99,12;g,-99,36.2,71;C,-99,36.2,60;F,-99,99,38;G,-99,36.2,114;g,-99,99,124;C,-99,99,70;F,-99,99,118;c,-99,36.2,125;G,-99,36.2,114;C,-99,36.2,130;G,-99,99,69;F,0.02,36.2,191;C,0.12,36.2,221;G,0.22,36.2,152;c,0.32,6.24,32;F,0.42,36.2,215;g,0.52,36.2,206;C,0.62,6.24,29;F,0.72,6.24,28;G,0.82,6.24,27;g,0.92,6.24,38;C,1.01,99,112;F,1.11,6.24,34;c,1.21,6.24,41;G,1.31,36.2,182;C,1.41,6.24,30;G,1.51,6.24,26;F,1.61,6.24,32;C,1.71,6.24,38;G,1.81,6.24,33;c,1.91,36.2,156;F,2,6.24,27;g,2.1,6.24,33;C,2.2,6.24,38;F,2.3,6.24,57;G,2.4,6.24,38;g,2.5,6.24,34;C,4.55,6.24,36;F,4.66,6.24,32;c,4.77,6.24,34;G,4.88,6.24,31;C,4.99,6.24,32;G,5.1,6.24,27;F,5.21,99,180;C,5.32,6.24,28;G,5.42,6.24,25;c,5.53,6.24,22;F,5.64,99,180;g,5.75,6.24,15;NG,8.7,12.6,32;NF,9.34,12.6,33;NO,10.3,12.6,33;g,40.03,99,38;E,40.29,99,28;C,43.42,99,27;F,43.47,99,22;G,43.51,99,32;g,43.56,99,22;C,43.6,99,27;F,43.65,99,17;c,43.69,99,26;G,43.74,99,35;C,43.78,99,29;G,43.83,99,32;F,43.87,99,31;C,43.92,99,28;G,43.96,99,38;c,44,99,41;F,44.05,99,34;g,44.1,99,34;C,44.14,99,38;F,44.18,99,33;G,44.23,99,24;g,44.27,99,33;C,44.32,99,38;F,44.36,99,31;c,44.41,99,31;G,44.45,99,31;C,44.5,99,32;G,44.54,99,25;F,44.59,99,31;C,44.63,99,34;G,44.68,99,34;c,44.72,99,39;F,44.77,99,36;g,44.81,99,17;C,44.86,99,30;F,44.9,99,33'
/** klatki po kolei, Int16: numer klatki (1/30 s), x, y, z (1/128 cm), obrót qx, qy, qz (1/32767) */
const ZSYP = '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'
