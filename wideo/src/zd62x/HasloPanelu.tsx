import React from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Kadr, V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { MENU, NIEB, Odczyt, Palec, pokaz, sr, uklad, w3, wcisniete, zwykly, type C, type Ekr, type Pole } from './EkranNieReaguje'
import { UI, rysujDotyk } from './ekrany'
import type { DrukarkaFilm } from './film'
import { Obwod } from './kableNakladki'
import type { Poza } from './Zasoby'
import { ZIEL, Zakaz, haslo, kl, nazwaNaStart, oknoSlowa, scenaKoncowa, stan, swiatlo, trzymaj, utworzFilm, zalane, type Budowa, type Koniec } from './Zestaw'

// Drukarka pyta na ekranie o hasło (ZD621d, ZD621t).
// Motyw: kłódka z czterema pierścieniami. Pierścienie kręcą się bez celu, zatrzymują na 1 2 3 4, robią się puste (nowsza drukarka),
// dostają własne cyfry, a na końcu kabłąk odskakuje. Druga, niebieska kłódka to hasło trybu chronionego.
// Instrukcja ZD621: System > Settings > Set Password („default printer password is 1234”, poza EMEA po 1 sierpnia 2025), „Front Panel Password/PIN”,
// „The printer is in Protected Mode … You cannot change these settings through the front panel”.

const F = 'InterHC, Inter, Arial, sans-serif'
const POM = '#F08A00'
const NOWE = [7, 3, 9, 2] // przykładowe hasło użytkownika

// ───────────────────────── ekran z polem na cztery cyfry i lista ustawień ─────────────────────────

/** klawisze: 0–9, 10 = cofnij, 11 = zatwierdź */
const klaw = (i: number): Pole => {
  const [w, r] = i === 10 ? [0, 3] : i === 0 ? [1, 3] : i === 11 ? [2, 3] : [(i - 1) % 3, Math.floor((i - 1) / 3)]
  return [274 + w * 69.33 + 0.7, 44 + r * 57 + 0.7, 274 + (w + 1) * 69.33 - 0.7, 44 + (r + 1) * 57 - 0.7]
}
const klodka = (c: C, x: number, y: number, s: number, kol: string, dz: string) => {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  c.strokeStyle = kol
  c.lineWidth = 4
  c.beginPath(); c.moveTo(-7.5, -2); c.lineTo(-7.5, -9); c.arc(0, -9, 7.5, Math.PI, 0); c.lineTo(7.5, -2); c.stroke()
  c.fillStyle = kol
  c.beginPath(); c.roundRect(-13, -3, 26, 20, 3.4); c.fill()
  c.fillStyle = dz
  c.beginPath(); c.arc(0, 5, 2.9, 0, 7); c.fill()
  c.fillRect(-1.4, 5, 2.8, 7)
  c.restore()
}
/** prośba o hasło: kłódka, cztery pola i klawisze; bez słów, bo instrukcja nie podaje tekstu tego ekranu */
const pin = (v: string, wyb = -1): Ekr => ({
  kl: `pin|${v}|${wyb}`,
  rys: (c) => {
    c.fillStyle = UI.nieb
    c.fillRect(0, 0, 482, 272)
    c.fillStyle = UI.ciem
    c.fillRect(0, 0, 482, 44)
    c.font = `600 13.5px ${F}`
    c.fillStyle = '#FFFFFF'
    c.textAlign = 'center'
    c.textBaseline = 'alphabetic'
    c.fillText('20:09', 241, 17)
    klodka(c, 241, 31, 0.52, '#FFFFFF', UI.ciem)
    klodka(c, 136.5, 96, 1.7, '#FFFFFF', UI.nieb)
    for (let i = 0; i < 4; i++) {
      const x = 17 + i * 62
      c.fillStyle = '#FFFFFF'
      c.beginPath(); c.roundRect(x, 154, 53, 66, 5); c.fill()
      if (i === v.length) { c.strokeStyle = UI.zol; c.lineWidth = 5; c.beginPath(); c.roundRect(x, 154, 53, 66, 5); c.stroke() }
      if (v[i] === '•') { c.fillStyle = '#1B1B1B'; c.beginPath(); c.arc(x + 26.5, 187, 9, 0, 7); c.fill() }
      else if (v[i]) { c.fillStyle = '#1B1B1B'; c.font = `750 46px ${F}`; c.fillText(v[i], x + 26.5, 203.5) }
    }
    c.fillStyle = '#D5D8DA'
    c.fillRect(272.6, 44, 209.4, 228)
    for (let i = 0; i < 12; i++) {
      const p = klaw(i)
      const [x, y] = sr(p)
      const b = i === wyb
      c.fillStyle = b ? UI.zol : UI.ciem
      c.fillRect(p[0], p[1], p[2] - p[0], p[3] - p[1])
      c.fillStyle = c.strokeStyle = b ? '#1B1B1B' : '#FFFFFF'
      c.lineWidth = 4.4
      c.lineCap = 'round'
      c.lineJoin = 'round'
      if (i < 10) { c.font = `700 29px ${F}`; c.fillText(String(i), x, y + 10.4) }
      else if (i === 10) { c.beginPath(); c.moveTo(x + 13, y); c.lineTo(x - 13, y); c.moveTo(x - 4, y - 9); c.lineTo(x - 13, y); c.lineTo(x - 4, y + 9); c.stroke() }
      else { c.beginPath(); c.moveTo(x - 12, y + 1); c.lineTo(x - 3.4, y + 9.6); c.lineTo(x + 12.6, y - 8.4); c.stroke() }
    }
  },
})
/** Menu > System: lista przewijana; kolejność pozycji z instrukcji (System Menu) */
const LISTA = ['Language', 'Program Language', 'Display Time Format', 'Password Level', 'Set Password', 'Power Up Action', 'Head Close Action', 'Screen Calibration', 'Restore Defaults']
const wiersz = (i: number, prz: number): Pole => [21, 44.5 + (i - prz) * 44.2, 251, 87.9 + (i - prz) * 44.2]
const lista = (prz: number, traf = -1): Ekr => {
  const q = Math.round(prz * 12) / 12
  return {
    kl: `lista|${q.toFixed(3)}|${traf}`,
    rys: (c) => {
      rysujDotyk(c, { e: 'system' })
      c.save()
      c.beginPath(); c.rect(21, 45, 230, 227); c.clip()
      c.fillStyle = '#FFFFFF'
      c.fillRect(21, 44, 230, 228)
      LISTA.forEach((a, i) => {
        const y = 46.5 + (i - q) * 44.2
        if (y > 272 || y < 0) return
        if (i === traf) { c.fillStyle = UI.zol; c.fillRect(21, y - 2, 230, 43.4) }
        c.save()
        c.translate(35.5, y + 21.5)
        c.fillStyle = '#232323'
        c.beginPath(); c.moveTo(0, 8.4); c.bezierCurveTo(-13, -1, -9.4, -8.4, -4.8, -8.2); c.bezierCurveTo(-2, -8.2, -0.6, -6.6, 0, -5.2); c.bezierCurveTo(0.6, -6.6, 2, -8.2, 4.8, -8.2); c.bezierCurveTo(9.4, -8.4, 13, -1, 0, 8.4); c.fill()
        c.fillStyle = '#FFFFFF'
        c.fillRect(-3.6, -1.7, 7.2, 1.9)
        c.fillRect(-0.95, -4.4, 1.9, 7.2)
        c.restore()
        c.font = `700 15.5px ${F}`
        c.fillStyle = '#1B1B1B'
        c.textAlign = 'left'
        c.fillText(a, 51, y + 26.5)
        c.fillStyle = '#B9BDBF'
        c.fillRect(21, y + 41.4, 230, 2)
      })
      c.restore()
    },
  }
}
const DOM = zwykly({ e: 'home' })
const DOMW = wcisniete({ e: 'home' }, MENU)
/** ekran główny z ramką wokół pól menu; m = 0..1 */
const domR = (m: number): Ekr => {
  const q = Math.round(m * 5) / 5
  return { kl: `domR|${q}`, rys: (c) => { rysujDotyk(c, { e: 'home' }); if (q > 0) { c.globalAlpha = q; c.strokeStyle = POM; c.lineWidth = 6; c.strokeRect(277, 91, 202, 178); c.globalAlpha = 1 } } }
}

/** dane drukarki z ramką wokół adresu IP; m = 0..1 */
const infoR = (m: number): Ekr => {
  const q = Math.round(m * 5) / 5
  return { kl: `infoR|${q}`, rys: (c) => { rysujDotyk(c, { e: 'info' }); if (q > 0) { c.globalAlpha = q; c.strokeStyle = '#FFFFFF'; c.lineWidth = 4; c.strokeRect(30, 99, 222, 49); c.globalAlpha = 1 } } }
}

// ───────────────────────── bryły ─────────────────────────

const mat = (kol: string, r = 0.45, cc = 0.3) => new THREE.MeshPhysicalMaterial({ color: kol, roughness: r, clearcoat: cc, clearcoatRoughness: 0.35 })
const siatka = (g: THREE.BufferGeometry, m: THREE.Material, rodz: THREE.Object3D, cien = true) => {
  const s = new THREE.Mesh(g, m)
  s.castShadow = cien
  s.receiveShadow = true
  rodz.add(s)
  return s
}
const TX = new Map<string, THREE.Texture>()
const napisana = (kl2: string, w: number, h: number, rys: (c: C) => void, wrap = false) => {
  let t = TX.get(kl2)
  if (!t) {
    const q = plotno(w, h)
    rys(q.getContext('2d')!)
    TX.set(kl2, (t = tekstura(q, wrap)))
  }
  return t
}
const plakat = (w: number, h: number, rodz: THREE.Object3D, map: THREE.Texture | null = null) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false, map }))
  rodz.add(m)
  return m
}

// pasek cyfr na pierścieniu: 0–9, dalej powtórka i puste pola (drukarka bez hasła)
const PUSTE = 14
const KOM = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '1', '', '', '', '', '', '', '8', '9']
const pasek = () => napisana('pasek', 220, 20 * 186, (c) => {
  c.fillStyle = '#FFFFFF'
  c.fillRect(0, 0, 220, 3720)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = `800 168px ${F}`
  KOM.forEach((a, i) => {
    const y = 3720 - (i + 0.5) * 186
    c.fillStyle = '#D5DCE1'
    c.fillRect(0, y + 91, 220, 4)
    c.fillStyle = TUSZ
    if (a) c.fillText(a, 110, y + 11)
    else { c.fillStyle = '#C2CCD3'; c.beginPath(); c.roundRect(66, y - 8, 88, 16, 8); c.fill() }
  })
}, true)
const RP = 3.1
const pierscien = () => {
  const [n, w, alfa] = [28, 2.12, (36 * Math.PI) / 180]
  const [P, UV, K, I]: number[][] = [[], [], [], []]
  for (let j = 0; j <= n; j++) {
    const a = lerp(-alfa, alfa, j / n)
    const j2 = 1 - 0.62 * Math.abs(a / alfa) ** 2.4
    for (const s of [0, 1]) {
      P.push((s - 0.5) * w, RP * Math.sin(a), RP * (Math.cos(a) - Math.cos(alfa)))
      UV.push(s, a / alfa / 20)
      K.push(j2, j2, j2)
    }
    if (j < n) { const q = 2 * j; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2))
  g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3))
  g.setIndex(I)
  g.computeVertexNormals()
  return g
}
const ZW = 11
const ZH = 9.4
const OKY = 1.25
export type UstawKlodke = { poz: V3; q: THREE.Quaternion; sk?: number; /** położenia pierścieni: 0–9 cyfra, 14 puste */ v?: number[]; /** kabłąk 0 zamknięty .. 1 otwarty */ sz?: number }
/** kłódka; środek układu w środku korpusu. Pomarańczowa ma cztery pierścienie, niebieska pole hasła z kropkami. */
class Klodka {
  g = new THREE.Group()
  private kab = new THREE.Group()
  private tx: THREE.Texture[] = []
  constructor(kol: string, napis: string, pier: boolean) {
    siatka(new RoundedBoxGeometry(ZW, ZH, 3.2, 5, 1.0), mat(kol, 0.38, 0.5), this.g)
    const szc = plakat(9.5, 4.05, this.g, napisana(`szcz|${pier}`, 950, 405, (c) => {
      c.fillStyle = '#1C2329'
      c.beginPath(); c.roundRect(0, 0, 950, 405, pier ? 40 : 60); c.fill()
      if (!pier) {
        c.fillStyle = '#FFFFFF'
        c.beginPath(); c.roundRect(34, 70, 882, 265, 34); c.fill()
        c.fillStyle = TUSZ
        for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(135 + i * 136, 202, 37, 0, 7); c.fill() }
      }
    }))
    szc.position.set(0, OKY, 1.612)
    if (pier) {
      const geo = pierscien()
      for (let i = 0; i < 4; i++) {
        const t = pasek().clone()
        t.needsUpdate = true
        const m = mat('#FFFFFF', 0.5, 0.3)
        m.map = t
        m.vertexColors = true
        const p = siatka(geo, m, this.g, false)
        p.position.set((i - 1.5) * 2.28, OKY, 1.63)
        this.tx.push(t)
      }
      for (const s of [-1, 1]) {
        const tr = siatka(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0.36), new THREE.Vector2(0.56, 0), new THREE.Vector2(0, -0.36)]), { depth: 0.12, bevelEnabled: false }), mat('#FFFFFF', 0.5, 0.1), this.g, false)
        tr.position.set(-5.18 * s, OKY, 1.6)
        tr.scale.x = s
        ;(tr.material as THREE.Material).side = THREE.DoubleSide
      }
    }
    const tab = plakat(9.6, 1.7, this.g, napisana(`nap|${napis}`, 960, 170, (c) => {
      c.font = `800 124px ${F}`
      c.fillStyle = '#FFFFFF'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      const w = c.measureText(napis).width
      if (w > 930) c.font = `800 ${(124 * 930) / w}px ${F}`
      c.fillText(napis, 480, 92)
    }))
    tab.position.set(0, -2.55, 1.615)
    // kabłąk: obrót wokół prawej nogi
    const pk: THREE.Vector3[] = []
    for (let i = 0; i <= 6; i++) pk.push(new THREE.Vector3(0, lerp(-1.2, 2.3, i / 6), 0))
    for (let i = 1; i < 24; i++) { const a = (i / 24) * Math.PI; pk.push(new THREE.Vector3(-3.3 + 3.3 * Math.cos(a), 2.3 + 3.3 * Math.sin(a), 0)) }
    for (let i = 0; i <= 6; i++) pk.push(new THREE.Vector3(-6.6, lerp(2.3, -1.2, i / 6), 0))
    const stal = mat('#C6CFD6', 0.25, 0.5)
    stal.metalness = 0.6
    siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pk), 160, 0.66, 18), stal, this.kab)
    const kon = siatka(new THREE.CylinderGeometry(0.66, 0.5, 0.2, 18), stal, this.kab)
    kon.position.set(-6.6, -1.3, 0)
    this.g.add(this.kab)
    for (const s of [-1, 1]) siatka(new THREE.CylinderGeometry(0.92, 0.92, 0.16, 24), mat('#1C2329', 0.7, 0), this.g, false).position.set(3.3 * s, ZH / 2 - 0.05, 0)
    this.g.visible = false
  }
  ustaw(o: UstawKlodke) {
    const { poz, q, sk = 1, v = [0, 0, 0, 0], sz = 0 } = o
    this.g.visible = sk > 0.001
    this.g.position.set(...poz)
    this.g.quaternion.copy(q)
    this.g.scale.setScalar(Math.max(0.001, sk))
    this.tx.forEach((t, i) => (t.offset.y = (v[i] + 0.5) / 20))
    this.kab.position.set(3.3, ZH / 2 - 0.4 + 2.1 * clamp01(sz * 1.6), 0)
    this.kab.rotation.y = 0.85 * clamp01((sz - 0.35) / 0.65)
  }
  p(x: number, y: number, z = 2): V3 {
    this.g.updateMatrixWorld()
    return this.g.localToWorld(new THREE.Vector3(x, y, z)).toArray() as V3
  }
}
const KP = [10.6, 11.6]
/** kalendarz z kartkami przekładanymi przez górną krawędź */
class Kalendarz {
  g = new THREE.Group()
  private s: THREE.Group[] = []
  constructor() {
    siatka(new RoundedBoxGeometry(KP[0] + 0.9, KP[1] + 1.5, 1.2, 4, 0.4), mat('#39434B', 0.5, 0.3), this.g).position.set(0, (KP[1] + 1.5) / 2, 0)
    ;['maja', 'czerwca', 'lipca', 'sierpnia'].forEach((m, i) => {
      const s = new THREE.Group()
      s.position.set(0, KP[1] + 0.86, 0.68 + 0.05 * (3 - i))
      const t = napisana(`kart|${m}`, KP[0] * 80, KP[1] * 80, (c) => {
        const [w, h] = [KP[0] * 80, KP[1] * 80]
        c.fillStyle = '#FFFFFF'
        c.fillRect(0, 0, w, h)
        c.fillStyle = i === 3 ? CZERW : '#6B7882'
        c.fillRect(0, 0, w, 230)
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = `800 158px ${F}`
        c.fillStyle = '#FFFFFF'
        c.fillText(m, w / 2, 122)
        c.fillStyle = TUSZ
        c.font = `800 500px ${F}`
        c.fillText('1', w / 2 - 10, 498)
        c.font = `750 150px ${F}`
        c.fillText('2025', w / 2, h - 108)
      })
      for (const strona of [THREE.FrontSide, THREE.BackSide]) {
        const q = siatka(new THREE.PlaneGeometry(KP[0], KP[1]), new THREE.MeshPhysicalMaterial({ color: strona === THREE.FrontSide ? '#FFFFFF' : '#E9EDF0', map: strona === THREE.FrontSide ? t : null, roughness: 0.8, side: strona }), s)
        q.position.y = -KP[1] / 2
      }
      this.g.add(s)
      this.s.push(s)
    })
    const stal = mat('#C6CFD6', 0.3, 0.4)
    stal.metalness = 0.6
    for (const x of [-3.2, 0, 3.2]) { const o = siatka(new THREE.TorusGeometry(0.62, 0.14, 10, 28), stal, this.g); o.position.set(x, KP[1] + 1.1, 0.5); o.rotation.y = Math.PI / 2 }
    this.g.visible = false
  }
  /** f = ile kartek już przełożonych (0..3) */
  ustaw(poz: V3, obrY: number, f: number, sk = 1) {
    this.g.visible = true
    this.g.position.set(...poz)
    this.g.rotation.y = obrY
    this.g.scale.setScalar(sk)
    this.s.forEach((s, i) => {
      const u = i === 3 ? 0 : clamp01(f - i)
      s.rotation.x = -5.95 * u
      s.visible = u < 0.999
    })
  }
}
/** oś czasu na podłodze: odcinek przed datą i po dacie */
class Os {
  g = new THREE.Group()
  private m = [mat(POM, 0.5, 0.1), mat('#7D8992', 0.5, 0.1)]
  private c = [new THREE.Group(), new THREE.Group()]
  constructor() {
    const pr = siatka(new RoundedBoxGeometry(60, 0.4, 2.4, 3, 0.18), this.m[0], this.c[0])
    pr.position.set(-30.4, 0.2, 0)
    const po = siatka(new RoundedBoxGeometry(44, 0.4, 2.4, 3, 0.18), this.m[1], this.c[1])
    po.position.set(22.4, 0.2, 0)
    const gr = siatka(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 3), new THREE.Vector2(5, 0), new THREE.Vector2(0, -3)]), { depth: 0.4, bevelEnabled: false }), this.m[1], this.c[1])
    gr.rotation.x = -Math.PI / 2
    gr.position.set(44, 0, 0)
    this.g.add(...this.c)
    this.g.visible = false
  }
  /** x = data na osi; po = podświetlony odcinek po dacie (0..1) */
  ustaw(x: number, z: number, po: number, sk = 1) {
    this.g.visible = true
    this.g.position.set(x, 0, z)
    this.c.forEach((c, i) => c.scale.set(sk, 1, 1 + 0.35 * (i ? po : 1 - po)))
    this.m[0].color.set(POM).lerp(new THREE.Color('#7D8992'), po)
    this.m[1].color.set('#7D8992').lerp(new THREE.Color(POM), po)
  }
}
/** dymek rozmowy z ogonkiem; og = x ogonka, w stronę dołu */
const dymek = (w: number, h: number, og: number, kol: string, tresc: THREE.Texture | null) => {
  const g = new THREE.Group()
  const s = new THREE.Shape()
  const [x0, x1, y0, y1, r] = [-w / 2, w / 2, -h / 2, h / 2, 1.3]
  s.moveTo(x0 + r, y0)
  s.lineTo(og - 1.3, y0); s.lineTo(og + (og < 0 ? -0.6 : 0.6), y0 - 2.3); s.lineTo(og + 1.3, y0)
  s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false)
  s.lineTo(x1, y1 - r); s.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false)
  s.lineTo(x0 + r, y1); s.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false)
  siatka(new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 3, curveSegments: 14 }), mat(kol, 0.5, 0.2), g)
  const t = plakat(w * 0.92, h * 0.84, g, tresc)
  t.position.z = 1.06
  g.visible = false
  return { g, t }
}
const pola4 = (n: number) => napisana(`pola|${n}`, 1200, 360, (c) => {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = `800 220px ${F}`
  for (let i = 0; i < 4; i++) {
    c.fillStyle = '#FFFFFF'
    c.beginPath(); c.roundRect(24 + i * 293, 24, 268, 312, 40); c.fill()
    c.fillStyle = TUSZ
    if (i < n) c.fillText(String(NOWE[i]), 158 + i * 293, 194)
  }
})
/** kasetka na hasła: skrzynka z wiekiem na tylnym zawiasie i dwie karty */
class Kasetka {
  g = new THREE.Group()
  private w = new THREE.Group()
  private k: THREE.Group[] = []
  constructor() {
    const m = mat('#4A5660', 0.42, 0.5)
    const [W, H2, G, s] = [17, 8, 8.4, 0.6]
    siatka(new THREE.BoxGeometry(W, s, G), m, this.g).position.set(0, s / 2, 0)
    for (const z of [-1, 1]) siatka(new RoundedBoxGeometry(W, H2, s, 3, 0.2), m, this.g).position.set(0, H2 / 2, (z * (G - s)) / 2)
    for (const x of [-1, 1]) siatka(new RoundedBoxGeometry(s, H2, G, 3, 0.2), m, this.g).position.set((x * (W - s)) / 2, H2 / 2, 0)
    siatka(new RoundedBoxGeometry(W + 0.5, 1.1, G + 0.5, 4, 0.35), mat('#5A6873', 0.42, 0.5), this.w).position.set(0, 0.45, G / 2)
    this.w.position.set(0, H2, -G / 2)
    this.g.add(this.w)
    const zm = siatka(new RoundedBoxGeometry(2.2, 2.4, 0.5, 3, 0.2), mat(POM, 0.4, 0.4), this.g)
    zm.position.set(0, H2 - 1.6, G / 2 + 0.2)
    const dz = plakat(1.3, 1.3, this.g, napisana('dziurka', 130, 130, (c) => { c.fillStyle = '#1C2329'; c.beginPath(); c.arc(65, 46, 24, 0, 7); c.fill(); c.fillRect(54, 50, 22, 56) }))
    dz.position.set(0, H2 - 1.65, G / 2 + 0.47)
    ;([[POM, 'hasło menu', 4], [NIEB, 'tryb chroniony', 6]] as const).forEach(([kol, tx, n]) => {
      const q = new THREE.Group()
      siatka(new RoundedBoxGeometry(11.6, 7, 0.3, 3, 0.14), mat('#FFFFFF', 0.7, 0.1), q)
      const p = plakat(11.6, 7, q, napisana(`karta|${tx}`, 1160, 700, (c) => {
        c.fillStyle = kol
        c.beginPath(); c.roundRect(0, 0, 1160, 250, [30, 30, 0, 0]); c.fill()
        c.font = `800 132px ${F}`
        c.fillStyle = '#FFFFFF'
        c.textBaseline = 'middle'
        c.fillText(tx, 60, 132)
        c.fillStyle = TUSZ
        for (let i = 0; i < n; i++) { c.beginPath(); c.arc(130 + i * 170, 470, 46, 0, 7); c.fill() }
      }))
      p.position.z = 0.17
      this.g.add(q)
      this.k.push(q)
    })
    this.g.visible = false
  }
  /** kar = wysokość kart nad miejscem w kasetce (cm); wieko 0 otwarte .. 1 zamknięte */
  ustaw(poz: V3, kar: number[], wieko: number) {
    this.g.visible = true
    this.g.position.set(...poz)
    this.k.forEach((q, i) => {
      q.position.set(i ? 1.6 : -1.6, 4.2 + kar[i], i ? 1.3 : -1.1)
      q.rotation.set(-0.12, 0, (i ? -0.05 : 0.06) * (1 + 0.06 * kar[i]))
      q.visible = wieko < 0.995
    })
    this.w.rotation.x = -1.95 * (1 - wieko)
  }
}
type Rekw = { zam: [Klodka, Klodka]; kal: Kalendarz; os: Os; dym: ReturnType<typeof dymek>[]; kas: Kasetka }
const REKW = new WeakMap<DrukarkaFilm, Rekw>()
const rekw = (d: DrukarkaFilm): Rekw => {
  let r = REKW.get(d)
  if (!r) {
    const n: Rekw = {
      zam: [new Klodka(POM, 'hasło menu', true), new Klodka(NIEB, 'tryb chroniony', false)],
      kal: new Kalendarz(),
      os: new Os(),
      dym: [
        dymek(11, 8.4, -2.6, '#FFFFFF', napisana('dym-klodka', 440, 300, (c) => klodka(c, 220, 128, 7.4, TUSZ, '#FFFFFF'))),
        dymek(20, 7.2, 5, NIEB, pola4(0)),
      ],
      kas: new Kasetka(),
    }
    const w = [n.zam[0].g, n.zam[1].g, n.kal.g, n.os.g, n.dym[0].g, n.dym[1].g, n.kas.g]
    w.forEach((g) => d.g.add(g))
    d.poZeruj.push(() => w.forEach((g) => (g.visible = false)))
    REKW.set(d, (r = n))
  }
  return r
}

// ───────────────────────── film ─────────────────────────

const hasloPanelu = (B: Budowa): Koniec => {
  const { T, H } = B
  const { K, YG, GUZ, EKR } = H
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => B.S(n))
  const { e, gora, nor } = uklad(H)
  // ustawienia kłódki: stoi obok drukarki, leży na ekranie, wisi obok ekranu
  const qStoi = (obrY = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, obrY, 0))
  const qLezy = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...gora), new THREE.Vector3(...nor)))
  const STOI: UstawKlodke = { poz: [18.4, 4.7, 5], q: qStoi(-0.2), sk: 1 }
  const naEkr = (u: number, v: number, sk: number): UstawKlodke => ({ poz: e(u, v, 1.7 * sk), q: qLezy, sk })
  const WISI: UstawKlodke = { poz: w3([EKR.sr[0] + 11, EKR.sr[1], EKR.sr[2]], gora, -0.9), q: qLezy, sk: 0.64 }
  const pomiedzy = (a: UstawKlodke, b: UstawKlodke, x: number): UstawKlodke => ({ poz: lerp3(a.poz, b.poz, x), q: a.q.clone().slerp(b.q, x), sk: lerp(a.sk ?? 1, b.sk ?? 1, x) })
  /** ekran i kłódka obok niego */
  const kEZ = (t: number, o: { az?: number; d?: number; x?: number; wg?: number } = {}) => {
    const { az = -2, d = 29.6, x = 4.4, wg = 1.5 } = o
    const c = w3(EKR.sr, gora, wg)
    return kl(t, K.ekran, { az, el: K.ekran.el - 7, d, cel: [c[0] + x, c[1], c[2]] })
  }
  const kE = (t: number, o: { az?: number; d?: number; wg?: number; x?: number; el?: number } = {}) => {
    const { az = -2, d = 17.9, wg = 1.2, x = 0, el = K.ekran.el - 3 } = o
    const c = w3(EKR.sr, gora, wg)
    return kl(t, K.ekran, { az, el, d, cel: [c[0] + x, c[1], c[2]] })
  }
  const kP = (i: number) => e(...sr(klaw(i)))
  /** pierścienie po kolei dochodzą do cyfr c w chwilach a */
  const naCyfry = (t: number, od: number[], c: number[], a: number[], dl = 0.26) => od.map((v, i) => lerp(v, c[i], k(t, a[i] - 0.02, a[i] - 0.02 + dl, SPR)))
  /** pierścienie kręcą się bez celu */
  const kreci = (t: number, a: number) => [5.2, -7.4, 6.6, -4.6].map((v, i) => { const x = [4, 8, 0, 6][i] + v * Math.max(0, t - a) + 0.35 * Math.sin(t * 3 + i); return ((x % 10) + 10) % 10 })
  const stuk = (a: number, g = 0.7) => { B.dz('dotyk', a, 0.8); B.dz('pokretlo', a + 0.02, g, { dl: 0.24 }) }

  // ═════ 1. Nazwa; palec na „Menu”, ekran pyta o hasło; czerwone zalanie, NIEZNANE HASŁO, pierścienie kręcą się bez celu ═════
  const nz = nazwaNaStart(B, T(1, 'pyta') - 0.02, { N: 1.5 })
  const NIE = T(1, 'nie') + 0.02
  const ME1 = nz.N + 1.12
  const PY = Math.max(ME1 + 0.34, T(1, 'pyta') - 0.06)
  const N2 = s2 + 0.42
  const k1: Kl[] = [
    ...nz.kad,
    kE(ME1 - 0.1, { az: -5, d: 19, el: K.ekran.el - 11, wg: 1.45 }),
    kE(NIE - 0.14, { az: 1, d: 18.6, wg: 1.45 }),
    kl(NIE + 0.62, K.przod, { az: -7, el: 11, dm: 1.44, cel: [4.4, YG * 0.74, 0] }),
    kl(N2 + 0.5, K.przod, { az: -2, el: 10, dm: 1.38, cel: [4.4, YG * 0.74, 0] }),
  ]
  const kam1 = (t: number) => lot(t, k1)
  const h1 = haslo({ tx: 'NIEZNANE HASŁO', ref: lot(N2, k1, { dryf: 0 }), szer: 0.82 })
  const f1 = (t: number) => bieg(t, 0.2, nz.N + 0.4, 6)
  const LAD = NIE + 0.5
  const poza1 = (kol: string | null): Poza => (d, t) => {
    const c = kam1(t)
    stan(d, H, 'gotowa', t)
    pokaz(d, t, [[-1, DOM], [ME1 + 0.03, DOMW], [PY, pin('')]])
    d.etykiety({ posuw: f1(t), wystaje: 0.4 + f1(t), druk: 'druk' })
    nz.rys(d, c, t)
    if (kol) {
      h1(d, c, oknoSlowa(t, NIE + 0.36, N2 + 0.3), '#FFFFFF', { dy: -0.9 * (1 - k(t, NIE + 0.36, NIE + 0.6, OUT)) })
      const o = 26 * (1 - k(t, NIE + 0.12, LAD, IN))
      rekw(d).zam[0].ustaw({ ...STOI, poz: [STOI.poz[0], STOI.poz[1] + o, STOI.poz[2]], v: kreci(t, NIE), sz: 0.12 * Math.exp(-7 * Math.max(0, t - LAD)) * Math.abs(Math.sin(22 * Math.max(0, t - LAD))) })
    }
    return { kadr: c, ust: kol ? zalane(kol, c) : swiatlo(c) }
  }
  const p1 = poza1(null)
  B.ujecie({ od: 0, poza: p1 })
  B.ujecie({ od: NIE, krag: { p: e(136, 187), dl: 0.42 }, poza: poza1(CZERW) })
  B.N.push({ od: ME1 - 0.55, doo: NIE + 0.1, poza: p1, el: (t, c) => <Palec t={t} od={ME1 - 0.55} doo={NIE + 0.1} kadr={c} p={(x) => w3(lerp3(e(...sr(MENU)), e(300, 300), k(x, ME1 + 0.3, ME1 + 0.8, IOQ)), nor, 0.1)} dot={[ME1]} /> })
  B.N.push({ od: ME1, doo: ME1 + 0.8, poza: p1, el: (t, c) => <Odczyt t={t} a={ME1} kadr={c} p={e(...sr(MENU))} zostaje={0.2} /> })
  B.napis('hasło na ekranie', T(1, 'pyta') + 0.06, NIE - 0.02)
  B.dz('druk', 0.2, 0.4, { dl: nz.N + 0.2 })
  B.dz('dotyk', ME1, 0.9)
  B.dz('klik', PY, 0.7)
  B.dz('uderzenie', NIE + 0.02, 1)
  B.dz('uderzenie', LAD, 0.9)
  B.dz('pokretlo', NIE + 0.3, 0.5, { dl: N2 - NIE - 0.3 })

  // ═════ 2. Kłódka zamyka „Menu” na ekranie, a etykiety drukują się bez hasła ═════
  const CH = T(2, 'chroni') + 0.06
  const DRU = T(2, 'drukować') - 0.04
  const N3 = s3 + 0.06
  const NAM = naEkr(462, 126, 0.25)
  const k2: Kl[] = [
    kE(N2, { az: -6, d: 18.7, x: 0.7, wg: 1.6 }),
    kE(T(2, 'menu') + 0.2, { az: -1, d: 17.9, x: 0.7, wg: 1.6 }),
    // ZD621t jest wyższa: dalej i niżej, żeby podpis nie zasłaniał ekranu z kłódką
    { ...kl(DRU + 0.62, K.calosc, { az: -20, el: 30, dm: H.t ? 1.1 : 0.86, cel: [0, YG * 0.52, 4] }), dy: H.t ? 0.075 : 0 },
    { ...kl(N3 + 0.4, K.calosc, { az: -11, el: 27, dm: H.t ? 1.04 : 0.8, cel: [0, YG * 0.52, 4] }), dy: H.t ? 0.075 : 0 },
  ]
  const kam2 = (t: number) => lot(t, k2)
  const f2 = (t: number) => bieg(t, DRU + 0.12, N3 + 0.5, 6.4)
  const v0 = [4, 8, 0, 6]
  const poza2: Poza = (d, t) => {
    const c = kam2(t)
    stan(d, H, 'gotowa', t)
    pokaz(d, t, [[-1, domR(k(t, CH + 0.06, CH + 0.3))]])
    d.etykiety({ posuw: f2(t), wystaje: 0.4 + Math.min(12, f2(t)), druk: 'druk' })
    const h = 9 * (1 - k(t, CH - 0.34, CH, IN))
    rekw(d).zam[0].ustaw({ ...NAM, poz: w3(NAM.poz, nor, h), v: v0, sz: 1 - k(t, CH + 0.04, CH + 0.2, IN) })
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: N2, krag: { p: [STOI.poz[0], STOI.poz[1] + 1.2, 6.8], dl: 0.42 }, poza: poza2 })
  B.napis('chroni ustawienia', CH - 0.12, DRU - 0.04)
  B.dz('uderzenie', CH, 0.8)
  B.dz('klik', CH + 0.18, 1)
  B.napis('druk bez hasła', DRU + 0.16, N3 + 0.02)
  B.dz('druk', DRU + 0.12, 0.5, { dl: N3 - DRU })

  // ═════ 3. Oś czasu: kalendarz przewraca kartki do 1 sierpnia 2025, drukarka stoi przed datą ═════
  const KX = 21.5
  const FL = [T(3, 'data') - 0.12, T(3, 'zakupu') + 0.02, T(3, 'drukarka') - 0.06]
  const WP = T(3, 'wpisz') - 0.06
  const kart = (t: number) => FL.reduce((s, a) => s + k(t, a, a + 0.46, IO), 0)
  const k3: Kl[] = [
    kl(N3, K.calosc, { az: 14, el: 15, d: 76, cel: [9.5, 8.4, 4] }),
    kl(FL[2] + 0.4, K.calosc, { az: 6, el: 13, d: 69, cel: [10.5, 8, 4] }),
    kl(T(3, 'pierwszym') + 0.2, K.calosc, { az: 2, el: 10, d: 42, cel: [KX - 2.6, 8.4, 6] }),
    kl(T(3, 'sierpnia') + 0.5, K.calosc, { az: -1, el: 10, d: 39.6, cel: [KX - 2, 8.2, 6] }),
    kl(WP - 0.5, K.calosc, { az: -10, el: 16, d: 60, cel: [6.6, 8.2, 4] }),
    kl(WP + 0.5, K.calosc, { az: -13, el: 16, d: 57, cel: [6, 8.2, 4] }),
  ]
  const kam3 = (t: number) => lot(t, k3)
  const poza3: Poza = (d, t) => {
    const c = kam3(t)
    stan(d, H, 'gotowa', t)
    pokaz(d, t, [[-1, pin('')]])
    d.etykiety({ posuw: 0, wystaje: 0.4, druk: 'druk' })
    const r = rekw(d)
    r.os.ustaw(KX, 14.4, 0, k(t, N3 + 0.1, N3 + 0.7, OUT))
    r.kal.ustaw([KX, 26 * (1 - k(t, N3 + 0.06, N3 + 0.42, IN)), 6], -0.14, kart(t))
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: N3, krag: { p: NAM.poz, dl: 0.44 }, poza: poza3 })
  B.napis('ważna data zakupu', T(3, 'ważna') + 0.02, T(3, 'przed') - 0.06)
  B.napis('kupiona przed 1 sierpnia 2025', T(3, 'przed') + 0.02, WP + 0.02)
  B.dz('uderzenie', N3 + 0.42, 0.8)
  FL.forEach((a) => B.dz('oderwij', a + 0.02, 0.6))

  // ═════ 3b. Cyfry 1 2 3 4 na ekranie; każda ustawia jeden pierścień, kabłąk odskakuje ═════
  const C1 = ['jeden', 'dwa', 'trzy', 'cztery'].map((w) => T(3, w) + 0.12)
  const N4 = s4 + 0.1
  const OTW3 = C1[3] + 0.34
  const kPin = (a: number[], c: number[]): [number, Ekr][] => a.flatMap((x, i): [number, Ekr][] => {
    const z = c.slice(0, i + 1).join('')
    return [[x + 0.02, pin(z, c[i])], [x + 0.2, pin(z)]]
  })
  const k3b: Kl[] = [
    kEZ(WP, { az: -5, d: 32 }),
    kEZ(C1[0], { az: -2, d: 30 }),
    kEZ(C1[3], { az: 1, d: 29.4 }),
    kEZ(N4 + 0.4, { az: 4, d: 29 }),
  ]
  const kam3b = (t: number) => lot(t, k3b)
  const poza3b: Poza = (d, t) => {
    const c = kam3b(t)
    stan(d, H, 'gotowa', t)
    pokaz(d, t, [[-1, pin('')], ...kPin(C1, [1, 2, 3, 4])])
    rekw(d).zam[0].ustaw({ ...WISI, v: naCyfry(t, v0, [1, 2, 3, 4], C1), sz: k(t, OTW3, OTW3 + 0.3, OUT) })
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: WP, krag: { p: EKR.sr, dl: 0.44 }, poza: poza3b })
  B.napis('hasło fabryczne 1234', T(3, 'fabryczne') - 0.02, N4 + 0.02)
  const poKl = (a: number[], c: number[]) => (t: number): V3 => {
    let q = lerp3(e(330, 330), kP(c[0]), k(t, a[0] - 0.62, a[0] - 0.12, IOQ))
    for (let i = 1; i < c.length; i++) q = lerp3(q, kP(c[i]), k(t, a[i - 1] + 0.1, a[i] - 0.06, IOQ))
    return w3(q, nor, 0.1)
  }
  B.N.push({ od: C1[0] - 0.7, doo: C1[3] + 0.5, poza: poza3b, el: (t, c) => <Palec t={t} od={C1[0] - 0.7} doo={C1[3] + 0.5} kadr={c} p={poKl(C1, [1, 2, 3, 4])} dot={C1} sk={0.6} /> })
  C1.forEach((a) => stuk(a, 0.9))
  B.dz('klik', OTW3, 1)

  // ═════ 4. Drukarka po dacie: pierścienie robią się puste ═════
  const NOW = T(4, 'nowsza')
  const PU = T(4, 'fabrycznego') - 0.1
  const N4b = T(4, 'ustawia') - 0.06
  const k4: Kl[] = [
    kl(N4, K.calosc, { az: -14, el: 15, d: 74, cel: [-3, 8.6, 4] }),
    kl(NOW + 0.4, K.calosc, { az: -6, el: 13, d: 69, cel: [-0.5, 8.4, 4] }),
    kl(PU + 0.2, K.calosc, { az: 2, el: 9, d: 45, cel: [14.6, 7.6, 4] }),
    kl(N4b + 0.5, K.calosc, { az: 6, el: 9, d: 41, cel: [15.2, 7.4, 4] }),
  ]
  const kam4 = (t: number) => lot(t, k4)
  const puste4 = (t: number) => [1, 2, 3, 4].map((v, i) => lerp(v, PUSTE + 0.2 * i - 0.3, k(t, PU + 0.09 * i, PU + 0.09 * i + 0.62, IO)))
  const poza4: Poza = (d, t) => {
    const c = kam4(t)
    stan(d, H, 'gotowa', t)
    pokaz(d, t, [[-1, pin('')]])
    d.etykiety({ posuw: 0, wystaje: 0.4, druk: 'druk' })
    const r = rekw(d)
    r.os.ustaw(-KX, 14.4, k(t, N4 + 0.1, N4 + 0.5, IO))
    r.kal.ustaw([-KX, 0, 6], 0.14, 3)
    r.zam[0].ustaw({ ...STOI, v: puste4(t) })
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: N4, krag: { p: WISI.poz, dl: 0.44 }, poza: poza4 })
  B.napis('kupiona później', NOW - 0.1, T(4, 'hasła') - 0.06)
  B.napis('bez hasła fabrycznego', T(4, 'hasła') + 0.02, N4b + 0.02)
  B.dz('pokretlo', PU, 0.9, { dl: 0.8 })

  // ═════ 4b. Pierwsze uruchomienie: przycisk zasilania, ekran prosi o ustawienie hasła, pierścienie dostają cyfry ═════
  const ON = N4b + 0.52
  const C2 = [0, 1, 2, 3].map((i) => T(4, 'uruchomieniu') - 0.06 + i * 0.26)
  const N5 = s5 + 0.14
  const prad = (t: number) => k(t, ON + 0.1, ON + 0.5, (v) => v)
  const k4b: Kl[] = [
    kEZ(N4b, { az: -6, d: 32, x: 3.6 }),
    kEZ(C2[0], { az: -2, d: 30.4, x: 4 }),
    kEZ(N5 + 0.4, { az: 2, d: 29.4, x: 4.4 }),
  ]
  const kam4b = (t: number) => lot(t, k4b)
  const vP = [0, 1, 2, 3].map((i) => PUSTE + 0.2 * i - 0.3)
  const poza4b: Poza = (d, t) => {
    const c = kam4b(t)
    stan(d, H, 'gotowa', t, { moc: prad(t) })
    pokaz(d, t, [[-1, pin('')], ...kPin(C2, NOWE)], prad(t))
    d.wcisnij('moc', trzymaj(t, ON - 0.04, ON + 0.1))
    rekw(d).zam[0].ustaw({ ...WISI, v: naCyfry(t, vP, NOWE, C2, 0.3) })
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: N4b, krag: { p: [STOI.poz[0], STOI.poz[1] + 1.2, 6.8], dl: 0.42 }, poza: poza4b })
  B.napis('hasło przy pierwszym uruchomieniu', T(4, 'przy') - 0.04, N5 + 0.02)
  B.R.push({ i: 'moc', od: ON - 0.16, doo: ON + 0.16, poza: poza4b })
  B.N.push({ od: C2[0] - 0.5, doo: N5 + 0.2, poza: poza4b, el: (t, c) => <Palec t={t} od={C2[0] - 0.5} doo={N5 + 0.2} kadr={c} p={poKl(C2, NOWE)} dot={C2} sk={0.6} /> })
  B.dz('guziki', ON, 1)
  B.dz('lampka', ON + 0.24, 0.7)
  C2.forEach((a) => stuk(a, 0.8))

  // ═════ 5. Pytanie do osoby, która konfigurowała drukarkę: dwa dymki, cztery cyfry trafiają na pierścienie ═════
  const DY = [T(5, 'zapytaj') - 0.1, T(5, 'konfigurowała') + 0.04]
  const HA = T(5, 'hasło')
  const C3 = [0, 1, 2, 3].map((i) => T(5, 'cztery') - 0.24 + i * 0.22)
  const ODP = [0, 1, 2, 3].map((i) => T(5, 'drukarkę') - 0.06 + i * 0.16) // cyfry w dymku odpowiedzi
  const LOT = [C3[0] - 0.52, C3[0] - 0.02] // dymek z odpowiedzią wpada w pierścienie
  const N6 = s6 + 0.1
  const yD = YG + 7.6
  const k5: Kl[] = [
    kl(N5, K.calosc, { az: -10, el: 9, d: 50 + YG * 1.9, cel: [6.4, YG * 0.6 + 7.8, 3] }),
    kl(HA - 0.2, K.calosc, { az: -3, el: 8, d: 47 + YG * 1.9, cel: [7.4, YG * 0.6 + 7.8, 3] }),
    kl(C3[0] + 0.24, K.calosc, { az: 4, el: 8, d: 45, cel: [16.6, 8.8, 5] }),
    kl(N6 + 0.4, K.calosc, { az: 9, el: 8, d: 41, cel: [17, 8.6, 5] }),
  ]
  const kam5 = (t: number) => lot(t, k5)
  const poza5: Poza = (d, t) => {
    const c = kam5(t)
    stan(d, H, 'gotowa', t)
    pokaz(d, t, [[-1, pin('')]])
    d.etykiety({ posuw: 0, wystaje: 0.4, druk: 'druk' })
    const r = rekw(d)
    r.dym.forEach((q, i) => {
      const l = i ? k(t, LOT[0], LOT[1], IO) : 0
      const u = k(t, DY[i], DY[i] + 0.3, SPR) * (1 - 0.96 * l)
      q.g.visible = u > 0.001 && l < 0.999
      q.g.scale.setScalar(Math.max(0.001, u))
      q.g.position.set(...lerp3([i ? 19.6 : -2.4, yD + (i ? 0.4 : 0) + 0.16 * Math.sin(t * 2.2 + i), i ? 5 : 3], [19, 5.9, 7], l))
      q.g.rotation.y = i ? -0.12 : 0.1
    })
    r.dym[1].t.material.map = pola4(ODP.filter((a) => t >= a).length)
    r.zam[0].ustaw({ ...STOI, poz: [19, 4.7, 5], v: naCyfry(t, v0, NOWE, C3, 0.3) })
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: N5, krag: { p: WISI.poz, dl: 0.44 }, poza: poza5 })
  B.napis('osoba od konfiguracji', T(5, 'osobę') - 0.04, HA - 0.12)
  B.napis('hasło to cztery cyfry', HA - 0.02, N6 + 0.02)
  DY.forEach((a) => B.dz('dotyk', a, 0.9))
  ODP.forEach((a) => B.dz('klik', a, 0.6))
  B.dz('nasun', LOT[0], 0.6)
  C3.forEach((a) => stuk(a, 0.9))

  // ═════ 6. Nowe hasło w menu: Menu, System, Set Password ═════
  const M6 = T(6, 'menu') + 0.12
  const SY = T(6, 'system')
  const PRW = [T(6, 'ustawienia') - 0.1, T(6, 'ustawienia') + 0.56]
  const SP = T(6, 'hasło') + 0.04
  const N7 = s7 + 0.12
  const prz = (t: number) => 2 * k(t, PRW[0], PRW[1], IO)
  const k6: Kl[] = [
    kE(N6, { az: 5, d: 18.8, wg: 1.35 }),
    kE(SY, { az: 1, d: 18.6, wg: 1.35 }),
    kE(SP, { az: -3, d: 18.3, wg: 1.35 }),
    kE(N7 + 0.5, { az: -5, d: 18.2, wg: 1.35 }),
  ]
  const kam6 = (t: number) => lot(t, k6)
  const poza6: Poza = (d, t) => {
    const c = kam6(t)
    stan(d, H, 'gotowa', t)
    if (t > PRW[0] && t < SP) pokaz(d, t, [[-1, lista(prz(t))]])
    else if (t >= SP) pokaz(d, t, [[-1, lista(2)], [SP + 0.03, lista(2, 4)], [SP + 0.5, pin('')]]) // lista zostaje przewinięta: bez powrotu na początek
    else pokaz(d, t, [[-1, DOM], [M6 + 0.04, DOMW], [M6 + 0.4, lista(0)]])
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: N6, krag: { p: [19, 5.9, 6.8], dl: 0.44 }, poza: poza6 })
  B.napis('Menu', M6 - 0.3, SY - 0.12)
  B.napis('System: ustawienia', SY - 0.04, SP - 0.14)
  B.napis('Set Password: nowe hasło', SP - 0.06, N7 + 0.02)
  const [pM, pS] = [e(...sr(MENU)), e(...sr(wiersz(4, 2)))]
  ;([[M6, pM], [SP, pS]] as [number, V3][]).forEach(([a, p]) => {
    B.N.push({ od: a, doo: a + 1, poza: poza6, el: (t, c) => <Odczyt t={t} a={a} kadr={c} p={p} zostaje={0.24} /> })
    B.dz('dotyk', a, 0.9)
  })
  const [w0, w1] = [e(200, 236), e(200, 236 - 88.4)]
  B.N.push({ od: M6 - 0.5, doo: SP + 0.5, poza: poza6, el: (t, c) => <Palec t={t} od={M6 - 0.5} doo={SP + 0.5} kadr={c} p={(x) => w3(lerp3(lerp3(lerp3(pM, w0, k(x, M6 + 0.5, PRW[0] - 0.06, IOQ)), w1, k(x, PRW[0], PRW[1], IO)), pS, k(x, PRW[1] + 0.1, SP - 0.1, IOQ)), nor, 0.1)} dot={[M6, SP]} sk={0.9} /> })
  B.N.push({ od: SP + 0.12, doo: SP + 0.52, poza: poza6, el: (t, c) => { const q = wiersz(4, 2); return <Obwod t={t} od={SP + 0.12} doo={SP + 0.52} kadr={c} P={[e(q[0], q[1]), e(q[2], q[1]), e(q[2], q[3]), e(q[0], q[3])]} kol={POM} ods={4} /> } })
  B.dz('marszcz', PRW[0], 0.3)

  // ═════ 7. Druga kłódka: tryb chroniony ═════
  const DR = T(7, 'drugie') + 0.1
  const N7b = T(7, 'blokuje') - 0.08
  const ZF = H.WYL[2] + 12
  const k7: Kl[] = [
    kl(N7, K.przod, { az: -12, el: 12, d: 55, cel: [-1.5, 9.2, ZF - 3] }),
    kl(DR + 0.3, K.przod, { az: -4, el: 10, d: 53, cel: [0, 9.2, ZF - 3] }),
    kl(N7b + 0.4, K.przod, { az: 5, el: 9, d: 49, cel: [1.2, 9, ZF - 3] }),
  ]
  const kam7 = (t: number) => lot(t, k7)
  const PARA = (i: 0 | 1): UstawKlodke => ({ poz: [i ? 7 : -7, 4.7, ZF], q: qStoi(i ? -0.08 : 0.08), sk: 1 })
  const poza7: Poza = (d, t) => {
    const c = kam7(t)
    stan(d, H, 'gotowa', t)
    pokaz(d, t, [[-1, DOM]])
    d.etykiety({ posuw: 0, wystaje: 0.4, druk: 'druk' })
    const r = rekw(d)
    r.zam[0].ustaw({ ...PARA(0), v: NOWE })
    const o = 22 * (1 - k(t, DR - 0.36, DR, IN))
    const b = PARA(1)
    r.zam[1].ustaw({ ...b, poz: [b.poz[0], b.poz[1] + o, b.poz[2]], sz: 1 - k(t, T(7, 'chronionego') - 0.1, T(7, 'chronionego') + 0.08, IN) })
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: N7, krag: { p: pS, dl: 0.44 }, poza: poza7 })
  B.napis('drugie hasło', T(7, 'drugie') - 0.06, T(7, 'trybu') - 0.08)
  B.napis('tryb chroniony', T(7, 'trybu') - 0.02, N7b + 0.02)
  B.dz('uderzenie', DR, 1)
  B.dz('klik', T(7, 'chronionego') + 0.06, 1)

  // ═════ 7b. Niebieska kłódka na danych sieci: dotyk na ekranie nic nie zmienia ═════
  const LK = T(7, 'ustawienia') - 0.06
  const DO = T(7, 'zmienisz') - 0.04
  const N8 = s8 + 0.1
  const NAS = naEkr(247, 152, 0.23)
  const k7b: Kl[] = [
    kE(N7b, { az: -6, d: 18.5, x: -0.6, wg: 1.75 }),
    kE(DO, { az: -1, d: 17.7, x: -0.6, wg: 1.75 }),
    kE(N8 + 0.4, { az: 3, d: 17.5, x: -0.6, wg: 1.75 }),
  ]
  const kam7b = (t: number) => lot(t, k7b)
  const poza7b: Poza = (d, t) => {
    const c = kam7b(t)
    stan(d, H, 'gotowa', t)
    pokaz(d, t, [[-1, infoR(k(t, LK + 0.02, LK + 0.24))]])
    const dr = DO + 0.02
    rekw(d).zam[1].ustaw({ ...NAS, poz: w3(w3(NAS.poz, nor, 8 * (1 - k(t, LK - 0.32, LK, IN))), [1, 0, 0], 0.16 * drga(t, dr)) })
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: N7b, krag: { p: [7, 5.9, ZF + 1.8], dl: 0.42 }, poza: poza7b })
  B.napis('zablokowane ustawienia sieci', LK - 0.02, T(7, 'nie') - 0.06)
  B.napis('bez zmian z ekranu', T(7, 'nie') + 0.02, N8 + 0.02)
  const pI = e(104, 128)
  B.N.push({ od: DO - 0.56, doo: DO + 0.44, poza: poza7b, el: (t, c) => <Palec t={t} od={DO - 0.56} doo={DO + 0.44} kadr={c} p={(x) => w3(lerp3(e(60, 290), pI, k(x, DO - 0.5, DO - 0.12, IOQ)), nor, 0.1)} dot={[DO]} sk={0.8} /> })
  B.N.push({ od: DO, doo: DO + 0.5, poza: poza7b, el: (t, c) => <Odczyt t={t} a={DO} kadr={c} p={pI} brak sk={0.8} /> })
  B.N.push({ od: DO + 0.36, doo: N8 + 0.2, poza: poza7b, el: (t, c) => <Zakaz t={t} od={DO + 0.36} doo={N8 + 0.2} kadr={c} p={pI} r={84} /> })
  B.dz('uderzenie', LK, 0.8)
  B.dz('dotyk', DO, 0.9)
  B.dz('uderzenie', DO + 0.38, 0.6)

  // ═════ 8. Oba hasła do kasetki ═════
  const KA = [T(8, 'zapisz') + 0.16, T(8, 'hasła') - 0.02]
  const WI = [T(8, 'bezpiecznym') + 0.06, T(8, 'bezpiecznym') + 0.5]
  const MOC = s9 + 0.56
  const N9 = s9 + 0.02
  const k8: Kl[] = [
    kl(N8, K.przod, { az: -14, el: 20, d: 57, cel: [-0.6, 9.6, ZF - 3] }),
    kl(WI[1], K.przod, { az: -2, el: 14, d: 50, cel: [0, 8.4, ZF - 3] }),
    kl(N9 + 0.4, K.przod, { az: 3, el: 12, d: 45, cel: [0, 7, ZF - 3] }),
  ]
  const kam8 = (t: number) => lot(t, k8)
  const poza8: Poza = (d, t) => {
    const c = kam8(t)
    stan(d, H, 'gotowa', t)
    pokaz(d, t, [[-1, DOM]])
    d.etykiety({ posuw: 0, wystaje: 0.4, druk: 'druk' })
    const kar = KA.map((a) => 5.4 + 16 * (1 - k(t, a - 0.36, a, OUT)) - 5.4 * k(t, a + 0.26, a + 0.52, IN))
    rekw(d).kas.ustaw([0, 0, ZF - 1], kar, k(t, WI[0], WI[1], IN))
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: N8, krag: { p: NAS.poz, dl: 0.44 }, poza: poza8 })
  B.napis('oba hasła zapisane', T(8, 'oba') - 0.2, T(8, 'bezpiecznym') - 0.06)
  B.napis('bezpieczne miejsce', T(8, 'bezpiecznym') + 0.02, N9 + 0.02)
  KA.forEach((a) => { B.dz('nasun', a - 0.3, 0.6); B.dz('klik', a + 0.5, 0.8) })
  B.dz('pokrywa', WI[1] - 0.06, 0.9)

  // ═════ 9. Zatwierdzenie hasła: zielone zalanie, kabłąk odskakuje, GOTOWE ═════
  const got = T(9, 'gotowe')
  const N10 = T(10, 'nikt') + 0.02
  const zgl = T(10, 'zgłoś')
  const kSl = { el: 11, dm: 1.44, cel: [4.4, YG * 0.74, 0] as V3 }
  const k9: Kl[] = [
    kEZ(N9, { az: -4, d: 31 }),
    kEZ(MOC + 0.26, { az: -1, d: 29.6 }),
    kl(got - 0.04, K.przod, { az: -6, ...kSl }),
    kl(N10 + 0.4, K.przod, { az: -2, ...kSl, dm: 1.38 }),
  ]
  const kam9 = (t: number) => lot(t, k9)
  const h9 = haslo({ tx: 'GOTOWE', ref: lot(got, k9, { dryf: 0 }), szer: 0.7 })
  const PRZEL = [MOC + 0.5, got - 0.06]
  const klod9 = (t: number) => pomiedzy(WISI, STOI, k(t, PRZEL[0], PRZEL[1], IO))
  const poza9 = (kol: string | null): Poza => (d, t) => {
    const c = kam9(t)
    stan(d, H, 'gotowa', t)
    pokaz(d, t, [[-1, pin('••••')], [MOC - 0.02, pin('••••', 11)], [MOC + 0.26, DOM]])
    d.etykiety({ posuw: 0, wystaje: 0.4, druk: 'druk' })
    rekw(d).zam[0].ustaw({ ...klod9(t), v: NOWE, sz: k(t, MOC + 0.1, MOC + 0.4, OUT) })
    if (kol) h9(d, c, oknoSlowa(t, got - 0.12, N10 + 0.3), '#FFFFFF', { dy: -0.9 * (1 - k(t, got - 0.12, got + 0.12, OUT)) })
    return { kadr: c, ust: kol ? zalane(kol, c) : swiatlo(c) }
  }
  const p9 = poza9(null)
  const p9z = poza9(ZIEL)
  B.ujecie({ od: N9, krag: { p: [0, 6.4, ZF + 3.4], dl: 0.42 }, poza: p9 })
  B.ujecie({ od: MOC, krag: { p: kP(11), dl: 0.4 }, poza: p9z })
  B.N.push({ od: N9 + 0.06, doo: MOC + 0.4, poza: p9z, el: (t, c) => <Palec t={t} od={N9 + 0.06} doo={MOC + 0.4} kadr={c} p={(x) => w3(lerp3(e(420, 330), kP(11), k(x, N9 + 0.06, MOC - 0.12, IOQ)), nor, 0.1)} dot={[MOC]} sk={0.62} /> })
  B.napis('hasło przyjęte', T(9, 'przyjęła') + 0.04, got - 0.16)
  B.dz('dotyk', MOC, 1)
  B.dz('lampka', MOC + 0.02, 1)
  B.dz('klik', MOC + 0.14, 1)
  B.dz('uderzenie', MOC + 0.04, 0.8)
  B.dz('uderzenie', got - 0.06, 1)

  // ═════ 10. Nikt nie zna hasła: kłódka zamyka się, pierścienie kręcą się bez celu ═════
  const k10: Kl[] = [
    kl(N10, K.przod, { az: -2, ...kSl, dm: 1.38 }),
    kl(T(10, 'hasła') + 0.3, K.przod, { az: 5, el: 9, d: 52, cel: [12.4, 8.2, 3] }),
    kl(zgl + 0.5, K.przod, { az: 9, el: 9, d: 48, cel: [12.8, 8.2, 3] }),
  ]
  const kam10 = (t: number) => lot(t, k10)
  const poza10: Poza = (d, t) => {
    const c = kam10(t)
    stan(d, H, 'gotowa', t)
    pokaz(d, t, [[-1, pin('')]])
    d.etykiety({ posuw: 0, wystaje: 0.4, druk: 'druk' })
    rekw(d).zam[0].ustaw({ ...STOI, v: kreci(t, N10 + 0.1), sz: 1 - k(t, N10 + 0.12, N10 + 0.34, IN) })
    return { kadr: c, ust: zalane(CZERW, c) }
  }
  const pZ: V3 = [STOI.poz[0], STOI.poz[1] + 1.2, 6.8]
  B.ujecie({ od: N10, krag: { p: pZ, dl: 0.42 }, poza: poza10 })
  B.napis('hasło nieznane', T(10, 'zna') - 0.04, zgl - 0.04)
  B.dz('uderzenie', N10 + 0.04, 0.9)
  B.dz('klik', N10 + 0.34, 1)
  B.dz('pokretlo', N10 + 0.3, 0.6, { dl: zgl - N10 })
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: pZ })
  return q
}

export const Zd621dHasloPanelu = utworzFilm('ZD621d', hasloPanelu)
export const Zd621tHasloPanelu = utworzFilm('ZD621t', hasloPanelu)
