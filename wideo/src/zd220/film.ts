import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { V3 } from '../hc100/silnik'
import { SKOK, Wstega, rysujTasme, type Rodzaj as RodzajB, type Teks } from '../zt610/model'
import { Blona, ZM_SKOS, boczna, plotno, tekstura, walec, wygladz, zaokr, zmarszczka } from '../zt231/model'
import { Kabel } from '../zt231/dodatki'
import { Drukarka, PAN, type Obrazy, type Wersja } from './model'
import { Dodatki } from './dodatki'
import { GILZA_E, GILZA_T, LIN_T, ROLKA_R, osRolki, torEtykiet, torTasmy, trzpien, type Tor } from './etykiety'
import { RW, WN } from './wnetrze'
import type { P2 } from './skorupa'

// ZD220/ZD230 do filmów „jedna usterka = jeden film”: do zaakceptowanego modelu dochodzą etykiety z rolką, taśma barwiąca („t”),
// obcinak (ZD230), kable, osady, patyczek, naciskane przyciski i wielkie słowa. Sam model (model.ts) się tu nie zmienia.

export { SKOK, type Tor }
/** szerokość podkładu etykiet i taśmy barwiącej (cm) */
export const SZER = 10.2
export const SZER_T = 10.8
/** raport = wydruk konfiguracji (jedno mignięcie); rapsiec, rapzera = raport drukarki sieciowej z adresem albo z samymi zerami */
export type Rodzaj = RodzajB | 'przesuniety' | 'znieksztalcony' | 'raport' | 'rapsiec' | 'rapzera'

const gladko = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export type OpcjeEtykiet = {
  /** ile cm taśmy już przeszło; wystaje = ile cm za krawędzią wylotu */
  posuw?: number
  wystaje?: number
  ugiecie?: number
  /** wydruk za linią grzejną i to, co jest przed nią */
  druk?: Rodzaj
  pusta?: Rodzaj
  bok?: number
  bokS?: (s: number) => number
  /** początek taśmy na torze (cm od wylotu, ujemne); domyślnie cała rolka */
  od?: number
  /** promień rolki; 0 = bez rolki */
  R?: number
  /** wolny koniec: odcinek toru zastąpiony własnym kształtem, np. taśma podniesiona nad pulpit */
  tor?: (s: number, t: Tor) => P2
}
export type OpcjeTasmy = {
  rz?: number
  rn?: number
  od?: number
  do?: number
  posuw?: number
  /** siła marszczenia 0..1 albo funkcja miejsca na torze */
  zm?: number | ((s: number, t: Tor) => number)
  zwis?: (x: number, s: number) => number
  /** od którego miejsca toru (licząc wstecz od czoła) folia jest srebrna: koniec rolki */
  srebro?: number
  rolka?: boolean
  gilza?: boolean
  folia?: boolean
  /** przesunięcie całych rolek (cm), np. przy wkładaniu */
  pz?: V3
  pn?: V3
}

export class DrukarkaFilm extends Drukarka {
  private gotowe = false
  /** wywoływane na końcu zeruj(): dodatki tematów */
  poZeruj: (() => void)[] = []
  tasma!: Wstega
  wydruk!: Wstega
  /** luźne kawałki taśmy o dowolnym kształcie */
  tasmy: Wstega[] = []
  rolka = new THREE.Group()
  private rolkaCz!: { walc: THREE.Mesh; boki: THREE.Mesh[] }
  private rolkaCien!: THREE.Mesh
  /** taśma barwiąca: siedzi na wózku, więc obraca się razem z nim */
  kalka = new THREE.Group()
  rolkaT = new THREE.Group()
  gilzaT = new THREE.Group()
  private zwoje: THREE.Group[] = []
  blona = new Blona(300, 170) // drobny krok wzdłuż toru: taśma gładko opina wałek nad głowicą
  srebrna = new Blona(260, 170)
  obcinak = new THREE.Group()
  noz = new THREE.Group()
  patyczek = new THREE.Group()
  private slup?: THREE.Mesh
  private osad: { m: THREE.Mesh; t: THREE.Texture; a: number; b: number }[] = []
  private klawisze: Record<string, THREE.MeshBasicMaterial> = {}
  private wtyki: Record<string, THREE.Group> = {}
  private kable: Record<string, Kabel> = {}
  private lanM: THREE.MeshBasicMaterial[] = []
  private hasla = new Map<string, { m: THREE.Mesh; w: number; h: number; dy: number; szer: number }>()
  dod!: Dodatki
  /** stan etykiet ustawiony ostatnio: do kamer i podpisów */
  tor!: Tor
  private maObc = false

  constructor(obrazy: Obrazy, wersja: Wersja = 'ZD220d', seria = false) {
    super(obrazy, wersja, seria)
    if (seria) this.buduj()
    this.gotowe = true
    this.zeruj()
  }
  /** wielkość cienia rolki (i odchodzącej od niej taśmy) 0..1: do ruchu rolki, wywołać po d.etykiety; 1 = zwykły cień */
  cienRolki(s: number) {
    const pelny = s >= 1
    for (const g of [this.rolka, this.tasma.g, this.wydruk.g]) g.traverse((m) => m !== this.rolkaCien && (m as THREE.Mesh).isMesh && (m.castShadow = pelny))
    this.rolkaCien.visible = !pelny && s > 0.01
    const R = this.rolkaCz.walc.scale.y
    this.rolkaCien.scale.set(s, R * s, R * s)
  }
  /** miejsce na torze etykiet w świecie (x = 0): s w cm od wylotu */
  naTorze(s: number, x = 0): V3 {
    const [z, y] = this.tor.p(s)
    return [x, y, z]
  }

  private buduj() {
    const { b, typ } = this
    const Z = b.Z
    const siatka = (g: THREE.BufferGeometry, m: THREE.Material, r: THREE.Object3D, cien = true) => {
      const s = new THREE.Mesh(g, m)
      s.castShadow = cien
      s.receiveShadow = true
      r.add(s)
      return s
    }
    const plast = (color: string, roughness = 0.5, clearcoat = 0.1) => new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat, clearcoatRoughness: 0.3, side: THREE.DoubleSide })

    // ── taśma etykiet i rolka
    const pam = new Map<string, [THREE.Texture, THREE.Texture]>()
    const teks: Teks = (r0, szer) => {
      const r = r0 as Rodzaj
      const kl = `${r}|${szer.toFixed(2)}`
      let t = pam.get(kl)
      if (!t) {
        t = [true, false].map((w) => {
          const k = plotno(Math.round(szer * 200), Math.round(SKOK * 200))
          rysujRodzaj(k, r, w, szer)
          return tekstura(k, true)
        }) as unknown as [THREE.Texture, THREE.Texture]
        pam.set(kl, t)
      }
      return t
    }
    const wst = (ns: number, druk = false) => {
      const w = new Wstega(teks, ns, 8, druk)
      this.g.add(w.g)
      return w
    }
    this.tasma = wst(420)
    this.wydruk = wst(200, true)
    this.tasmy = [wst(160, true), wst(160, true), wst(160, true), wst(160, true)]
    this.g.add(this.rolka)
    {
      const papier = new THREE.MeshStandardMaterial({ color: '#EFE6D0', roughness: 0.68 })
      const g = new THREE.CylinderGeometry(1, 1, SZER, 160, 1, true)
      g.rotateZ(-Math.PI / 2)
      const walc = siatka(g, papier, this.rolka)
      const k = plotno(1400, 1400)
      const c = k.getContext('2d')!
      c.fillStyle = '#F3F1EA'
      c.fillRect(0, 0, 1400, 1400)
      let l = 3
      const los = () => (l = (l * 16807) % 2147483647) / 2147483647
      for (let r = 120; r < 700; r += 2.2) {
        const j = los()
        c.strokeStyle = `rgba(120,100,60,${0.05 + 0.16 * j})`
        c.lineWidth = 1 + j * 0.9
        c.beginPath()
        c.arc(700 + (j - 0.5) * 1.2, 700, r, 0, 7)
        c.stroke()
      }
      const mb = new THREE.MeshStandardMaterial({ map: tekstura(k), roughness: 0.72, side: THREE.DoubleSide })
      const tekt = new THREE.MeshStandardMaterial({ color: '#A67C50', roughness: 0.85, side: THREE.DoubleSide })
      const boki = [-SZER / 2, SZER / 2].map((x) => {
        const p = siatka(new THREE.RingGeometry(GILZA_E[1], 6, 160, 1), mb, this.rolka)
        p.rotation.y = Math.PI / 2
        p.position.x = x
        const q = siatka(new THREE.RingGeometry(GILZA_E[0], GILZA_E[1], 96, 1), tekt, this.rolka)
        q.rotation.y = Math.PI / 2
        q.position.x = x
        return p
      })
      for (const r of GILZA_E) {
        const w = new THREE.CylinderGeometry(r, r, SZER, 96, 1, true)
        w.rotateZ(-Math.PI / 2)
        siatka(w, tekt, this.rolka)
      }
      this.rolkaCz = { walc, boki }
      // cień rolki w ruchu: niewidoczny walec o zmiennej wielkości, żeby cień narastał, a nie pojawiał się w jednej klatce
      const gc = new THREE.LatheGeometry([[GILZA_E[0] / 5, -SZER / 2], [1, -SZER / 2], [1, SZER / 2], [GILZA_E[0] / 5, SZER / 2], [GILZA_E[0] / 5, -SZER / 2]].map(([x, y]) => new THREE.Vector2(x, y)), 96)
      gc.rotateZ(-Math.PI / 2)
      this.rolkaCien = new THREE.Mesh(gc, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }))
      this.rolkaCien.castShadow = true
      this.rolkaCien.visible = false
      this.rolka.add(this.rolkaCien)
      const [z, y] = osRolki(b, typ)
      this.rolka.position.set(0, y, z)
    }

    // ── taśma barwiąca
    if (typ === 't') {
      this.w.wozek!.children[0].add(this.kalka)
      const zwM = new THREE.MeshPhysicalMaterial({ color: '#0C0D0F', roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.28, envMapIntensity: 1.5 })
      const kr = plotno(1024, 1024)
      const c = kr.getContext('2d')!
      c.fillStyle = '#1B1C1F'
      c.fillRect(0, 0, 1024, 1024)
      let l = 5
      const los = () => (l = (l * 16807) % 2147483647) / 2147483647
      for (let rr = 150; rr < 512; rr += 1.6) {
        c.strokeStyle = `rgba(${los() > 0.5 ? '255,255,255' : '0,0,0'},${0.03 + 0.1 * los()})`
        c.lineWidth = 1 + los()
        c.beginPath()
        c.arc(512, 512, rr, 0, Math.PI * 2)
        c.stroke()
      }
      const bokM = new THREE.MeshPhysicalMaterial({ map: tekstura(kr), roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, side: THREE.DoubleSide })
      const tekt = new THREE.MeshStandardMaterial({ color: '#B8895A', roughness: 0.86, side: THREE.DoubleSide })
      const KS = SZER_T
      for (const [gr, i] of [[this.rolkaT, 'dol'], [this.gilzaT, 'gora']] as [THREE.Group, 'dol' | 'gora'][]) {
        const [z, y] = trzpien(b, i)
        gr.position.set(0, y, z)
        this.kalka.add(gr)
        for (const r of [GILZA_T, 0.72]) {
          const tu = new THREE.CylinderGeometry(r, r, KS + 0.7, 96, 1, true)
          tu.rotateZ(-Math.PI / 2)
          siatka(tu, tekt, gr)
        }
        for (const x of [-KS / 2 - 0.35, KS / 2 + 0.35]) {
          const q = siatka(new THREE.RingGeometry(0.72, GILZA_T, 96, 1), tekt, gr)
          q.rotation.y = Math.PI / 2
          q.position.x = x
        }
        const zw = new THREE.Group()
        gr.add(zw)
        const cyl = new THREE.CylinderGeometry(1, 1, KS - 0.06, 128, 1, true)
        cyl.rotateZ(-Math.PI / 2)
        siatka(cyl, zwM, zw)
        for (const x of [-KS / 2 + 0.03, KS / 2 - 0.03]) {
          const pp = siatka(new THREE.RingGeometry(0.3, 1, 128, 1), bokM, zw)
          pp.rotation.y = Math.PI / 2
          pp.position.x = x
        }
        this.zwoje.push(zw)
      }
      this.kalka.add(this.blona.g, this.srebrna.g)
      this.srebrna.mat.color.set('#C6CBD0')
      this.srebrna.mat.metalness = 0.85
      this.srebrna.mat.roughness = 0.24
    }

    // ── osad na linii grzejnej i klej na wałku; odsłaniane od x do prawego brzegu
    {
      const plamy = (w: number, h: number, kol: string, n: number, m: number, rm = 34, sz = 2.2) => {
        const k = plotno(w, h)
        const c = k.getContext('2d')!
        let l = 11
        const los = () => (l = (l * 16807) % 2147483647) / 2147483647
        for (let i = 0; i < n; i++) {
          const r = 4 + rm * los() ** 2
          const x = los() * w
          const y = rm < 30 ? los() * h : h / 2 + (los() + los() - 1) * h * 0.42
          const g = c.createRadialGradient(x, y, 0, x, y, r)
          const a = m * (0.35 + 0.65 * los())
          g.addColorStop(0, `rgba(${kol},${a})`)
          g.addColorStop(1, `rgba(${kol},0)`)
          c.fillStyle = g
          c.save()
          c.translate(x, y)
          c.scale(sz, 1)
          c.translate(-x, -y)
          c.fillRect(x - r, y - r, 2 * r, 2 * r)
          c.restore()
        }
        return tekstura(k)
      }
      const [xa, xb] = typ === 'd' ? [-5.7, 5.4] : [-5.8, 5.6]
      const wys = typ === 'd' ? 1.5 : 0.78
      const t = plamy(2480, typ === 'd' ? 330 : 180, '16,15,15', typ === 'd' ? 1500 : 1700, 0.7)
      const g = new THREE.PlaneGeometry(1, wys)
      g.translate(0.5, 0, 0)
      for (let i = 0; i < 2; i++) {
        const tt = i ? t.clone() : t
        const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tt, transparent: true, roughness: 0.9, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
        m.renderOrder = 1
        if (typ === 'd') {
          m.rotation.x = Math.PI / 2
          m.position.set(xa, (WN.d.wal[1] + RW + 0.35) / 10 - 0.008, Z(WN.d.wal[0] + 1))
          this.klapaW.add(m)
        } else {
          m.position.set(xa, LIN_T[1] / 10 - 0.22, Z(LIN_T[0]) + 0.008)
          this.w.wozek!.children[0].add(m)
        }
        this.osad.push({ m, t: tt, a: xa, b: xb })
      }
      const [wa, wb] = WN[typ].walX.map((v) => v / 10)
      const tw = plamy(800, 2200, '206,198,172', 2600, 0.5, 13, 1.5)
      tw.wrapS = tw.wrapT = THREE.RepeatWrapping
      const gw = new THREE.CylinderGeometry(RW / 10 + 0.012, RW / 10 + 0.012, 1, 96, 1, true)
      gw.rotateZ(-Math.PI / 2)
      gw.translate(0.5, 0, 0)
      const mw = new THREE.Mesh(gw, new THREE.MeshStandardMaterial({ map: tw, transparent: true, roughness: 0.55, depthWrite: false }))
      mw.renderOrder = 1
      this.w.wal.add(mw)
      this.osad.push({ m: mw, t: tw, a: wa, b: wb })
    }

    // ── patyczek do czyszczenia: wata w początku układu, trzonek w stronę +z
    this.g.add(this.patyczek)
    {
      const w = siatka(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.95 }), this.patyczek)
      w.scale.set(0.34, 0.34, 0.85)
      const t = siatka(new THREE.CylinderGeometry(0.11, 0.11, 13, 20), new THREE.MeshStandardMaterial({ color: '#F4F1E8', roughness: 0.6 }), this.patyczek)
      t.rotation.x = Math.PI / 2
      t.position.z = 7.1
    }

    // ── naciśnięcie przycisku: folia ugina się, więc pole ciemnieje od brzegów
    {
      const P = PAN[typ]
      const cien = (okr: boolean, w: number, h: number) => {
        const k = plotno(Math.round(w * 260), Math.round(h * 260))
        const c = k.getContext('2d')!
        c.beginPath()
        if (okr) c.arc(k.width / 2, k.height / 2, k.width / 2 - 2, 0, 7)
        else c.roundRect(2, 2, k.width - 4, k.height - 4, 34)
        c.clip()
        c.fillStyle = 'rgba(0,0,0,.34)'
        c.fillRect(0, 0, k.width, k.height)
        c.shadowColor = 'rgba(0,0,0,.9)'
        c.shadowBlur = 40
        c.lineWidth = 26
        c.strokeStyle = 'rgba(0,0,0,.75)'
        c.beginPath()
        if (okr) c.arc(k.width / 2, k.height / 2, k.width / 2 + 10, 0, 7)
        else c.roundRect(-10, -10, k.width + 20, k.height + 20, 40)
        c.stroke()
        return tekstura(k)
      }
      const [mx, mz, mr] = P.moc
      const [[fx0, fx1], [fz0, fz1]] = P.feed
      for (const [n, x0, x1, z0, z1, okr] of [['moc', mx - mr, mx + mr, mz - mr, mz + mr, true], ['feed', fx0, fx1, fz0, fz1, false]] as [string, number, number, number, number, boolean][]) {
        const m = new THREE.MeshBasicMaterial({ map: cien(okr, (x1 - x0) / 10, (z1 - z0) / 10), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 })
        this.klawisze[n] = m
        siatka(this.naKlapie(x0 / 10, x1 / 10, z0, z1, 0.03), m, this.klapaW, false).renderOrder = 4
      }
    }

    // ── kable z tyłu: USB, Ethernet (ZD230) i zasilanie
    {
      const wtyk = (nazwa: string, w: number, h: number, dl: number, kol: THREE.Material, r: number) => {
        const g = new THREE.Group()
        this.g.add(g)
        siatka(new RoundedBoxGeometry(w, h, dl, 3, 0.15), kol, g).position.z = -dl / 2
        const kb = new Kabel(r, kol, 90, 12)
        this.g.add(kb.m)
        this.wtyki[nazwa] = g
        this.kable[nazwa] = kb
        return g
      }
      const czar = plast('#17181A', 0.5, 0.1)
      const u = wtyk('usb', 1.25, 1.15, 2.4, czar, 0.24)
      siatka(new RoundedBoxGeometry(0.8, 0.72, 0.9, 2, 0.06), new THREE.MeshPhysicalMaterial({ color: '#C5CACE', metalness: 0.9, roughness: 0.3 }), u).position.z = 0.4
      const zas = wtyk('zas', 1.0, 1.0, 2.2, czar, 0.2)
      siatka(walec(0.27, 0, 0.9, 0, 0, 28, 0.04).rotateY(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#C5CACE', metalness: 0.9, roughness: 0.3 }), zas)
      if (wersjaEth(this.wersja)) {
        const l = wtyk('lan', 1.12, 0.86, 1.6, plast('#3C86D6', 0.45, 0.1), 0.24)
        siatka(new RoundedBoxGeometry(1.0, 0.74, 1.0, 2, 0.05), plast('#CFE0F2', 0.25, 0.6), l).position.z = 0.4
        const zt = (typ === 'd' ? 214 : 262.5) + 0.6
        for (const [x, kol] of [[3.98, '#2CD04E'], [4.82, '#FFB01F']] as [number, string][]) {
          const m = new THREE.MeshBasicMaterial({ color: kol, toneMapped: false })
          const q = siatka(new THREE.PlaneGeometry(0.3, 0.15), m, this.g, false)
          q.position.set(x, 2.15, Z(zt + 0.55))
          q.rotation.y = Math.PI
          this.lanM.push(m)
        }
      }
    }
    if (this.wersja.startsWith('ZD230')) this.budujObcinak(siatka)
    this.dod = new Dodatki(this)
  }

  /** obcinak (opcja fabryczna ZD230): moduł z przodu, wg rysunków „Printer with Cutter Option” obu instrukcji */
  private budujObcinak(siatka: (g: THREE.BufferGeometry, m: THREE.Material, r: THREE.Object3D, cien?: boolean) => THREE.Mesh) {
    const { typ, b, mat } = this
    const Z = b.Z
    const G = this.obcinak
    this.g.add(G)
    const D = typ === 'd'
      ? { P: [[14, 95.6], [0, 96.4, 6], [-9.6, 87.6, 9], [-14, 74, 16], [-14, 30, 20], [-9.6, 7.4, 9], [0, 4.4], [14, 4.4]], X: 82, y: [58.8, 76.4], x: 62.6, zp: -13.2, tyl: 2, yb: 67.6, zeb: 13, kr: 9.1, logo: [52.8, 34.5, 13.7, 15] }
      : { P: [[21, 85], [6, 84.4, 6], [-3.4, 77.4, 8], [-7.3, 66, 14], [-7.3, 32, 20], [-2.6, 6.4, 8], [4, 3], [21, 3]], X: 79.6, y: [47.8, 66.8], x: 63.6, zp: -6.6, tyl: 9, yb: 57.8, zeb: 12, kr: 10.2, logo: null }
    const pr = zaokr(D.P.map(([z, y, r]) => [Z(z), y / 10, (r ?? 0) / 10] as [number, number, number]), 10)
    const x0 = D.x / 10
    const X = D.X / 10
    const [yd, yg] = D.y.map((v) => v / 10)
    // przecięcie profilu poziomą linią: część nad i pod szczeliną
    const tnij = (y: number, gora: boolean): P2[] => {
      const w: P2[] = []
      pr.forEach((p, i) => {
        const q = pr[(i + 1) % pr.length]
        const we = (v: P2) => (gora ? v[1] >= y : v[1] <= y)
        if (we(p)) w.push(p)
        if (we(p) !== we(q)) w.push([p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]), y])
      })
      return w
    }
    siatka(boczna(tnij(yg, true), -x0, x0, 0), mat.obud, G)
    siatka(boczna(tnij(yd, false), -x0, x0, 0), mat.obud, G)
    // boki z zaokrągloną krawędzią
    const n = pr.length
    const norm = pr.map((p, i) => {
      const a = pr[(i - 1 + n) % n]
      const c = pr[(i + 1) % n]
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1
      return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l] as P2
    })
    const sr = pr.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0])
    const zn0 = Math.sign(norm.reduce((s, q, i) => s + q[0] * (pr[i][0] - sr[0]) + q[1] * (pr[i][1] - sr[1]), 0))
    for (const zn of [-1, 1]) {
      const r = 0.75
      const W: { x: number; d: number }[] = [{ x: x0, d: 0 }, ...Array.from({ length: 11 }, (_, i) => { const a = ((i / 10) * Math.PI) / 2; return { x: X - r + r * Math.sin(a), d: r * (1 - Math.cos(a)) } })]
      const p: number[] = []
      const I: number[] = []
      for (const { x, d } of W) pr.forEach(([z, y], j) => p.push(zn * x, y - norm[j][1] * zn0 * d * 0.8, z - norm[j][0] * zn0 * d))
      for (let i = 0; i < W.length - 1; i++) for (let j = 0; j < n - 1; j++) { const [a, c] = [i * n + j, i * n + j + 1]; if (zn * zn0 > 0) I.push(a, c, a + n, c, c + n, a + n); else I.push(a, a + n, c, c, a + n, c + n) }
      const s0 = (W.length - 1) * n
      const cs = p.length / 3
      p.push(zn * X, sr[1], sr[0])
      for (let j = 0; j < n - 1; j++) if (zn * zn0 > 0) I.push(s0 + j, s0 + j + 1, cs); else I.push(s0 + j, cs, s0 + j + 1)
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
      g.setIndex(I)
      siatka(wygladz(g, 0.5), mat.obud, G)
    }
    // wnętrze szczeliny: sufit, ściany, pochylnia z żebrami i ostrza w głębi
    const zf = Z(D.zp)
    const zt = Z(D.tyl)
    const yt = D.yb / 10
    const gl = new THREE.MeshPhysicalMaterial({ color: '#14171B', roughness: 0.5, clearcoat: 0.2, side: THREE.DoubleSide })
    const mrok = new THREE.MeshBasicMaterial({ color: '#050607', side: THREE.DoubleSide })
    const czw = (P: V3[], m: THREE.Material) => {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute([...P[0], ...P[1], ...P[2], ...P[0], ...P[2], ...P[3]], 3))
      g.computeVertexNormals()
      return siatka(g, m, G)
    }
    const x1 = x0 - 0.25
    // wysokość etykiety przy nożu: nóż wisi tuż nad nią, dolne ostrze leży pod nią
    const et = typ === 'd' ? 7.18 : 6.33
    const sf = yg - 0.02
    czw([[-x0, yd, zf], [x0, yd, zf], [x1, yt - 0.18, zt], [-x1, yt - 0.18, zt]], gl)
    czw([[-x0, yg, zf], [x0, yg, zf], [x1, sf, zt], [-x1, sf, zt]], gl)
    for (const s of [-1, 1]) czw([[s * x0, yd, zf], [s * x0, yg, zf], [s * x1, sf, zt], [s * x1, yt - 0.18, zt]], gl)
    czw([[-x1, yt - 0.18, zt - 0.02], [x1, yt - 0.18, zt - 0.02], [x1, sf, zt - 0.02], [-x1, sf, zt - 0.02]], mrok)
    for (let i = 0; i < D.zeb; i++) {
      const x = (i - (D.zeb - 1) / 2) * (D.kr / 10)
      const g = boczna([[zf - 0.05, yd - 0.05], [zf - 0.05, yd + 0.06], [zf - 0.55, yd + 0.42], [zt + 0.3, yt - 0.1], [zt + 0.3, yt - 0.3]], x - 0.06, x + 0.06, 0.02)
      siatka(g, gl, G)
    }
    // nóż: jasna listwa nad etykietą; wysunięty zasłania szczelinę
    G.add(this.noz)
    const stal = new THREE.MeshPhysicalMaterial({ color: '#D3D8DC', metalness: 0.95, roughness: 0.2, clearcoat: 0.4 })
    siatka(boczna([[zt + 0.1, yg + 0.5], [zt + 0.16, yg + 0.5], [zt + 0.16, et + 0.2], [zt + 0.1, et + 0.12]], -x1 + 0.1, x1 - 0.1, 0.01), stal, this.noz)
    siatka(boczna([[zt + 0.02, yt - 0.16], [zt + 0.08, yt - 0.16], [zt + 0.08, et - 0.42], [zt + 0.02, et - 0.42]], -x1 + 0.1, x1 - 0.1, 0.01), stal, G)
    if (D.logo) {
      const [lx, ly, lw, lh] = D.logo
      const k = plotno(582, 642)
      const q = k.getContext('2d')!
      q.drawImage(this.logo, 71, 45, 194, 214, 0, 0, 582, 642)
      q.globalCompositeOperation = 'source-in'
      q.fillStyle = '#EEF0F0'
      q.fillRect(0, 0, 582, 642)
      const m = siatka(new THREE.PlaneGeometry(lw / 10, lh / 10), new THREE.MeshStandardMaterial({ map: tekstura(k), transparent: true, roughness: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), G, false)
      m.position.set(lx / 10, ly / 10, Z(-14) + 0.012)
    }
  }

  // ───────────── stany do filmów

  otworz(k: number) {
    super.otworz(k)
    // taśma matowieje, gdy klapa jest w ruchu: bez tego odbicie światła przeskakuje po taśmie na jedną klatkę i obraz mruga
    if (this.typ === 't' && this.blona) {
      const x = Math.min(1, Math.max(0, (k - 0.84) / 0.15))
      const g = x * x * (3 - 2 * x)
      Object.assign(this.blona.mat, { clearcoat: 0.7 * g, roughness: 0.82 - 0.46 * g, envMapIntensity: 2.6 - 1.1 * g })
    }
    // czarne tło szczeliny wylotu chowa się w klapie, gdy klapa idzie w górę
    this.w?.tlo.forEach((m) => {
      const x = Math.min(1, k * 7)
      m.position.y = (m.userData.y as number) + 0.5 * x
      m.scale.y = 1 - 0.97 * x
    })
  }
  /** moduł obcinaka zamontowany; noz 0 = schowany, 1 = opuszczony na etykietę */
  obetnij(widac: boolean, noz = 0) {
    this.maObc = widac && this.wersja.startsWith('ZD230')
    this.obcinak.visible = this.maObc
    this.noz.position.y = -0.62 * noz
  }
  /** etykiety od rolki do wylotu; null = bez etykiet */
  etykiety(o: OpcjeEtykiet | null = {}) {
    const wid = !!o
    this.tasma.g.visible = this.wydruk.g.visible = this.rolka.visible = false
    const { posuw = 0, wystaje = 1.2, ugiecie = 1, druk = 'druk', pusta = 'puste', bok = 0, bokS, R = ROLKA_R[this.typ], tor } = o ?? {}
    const T = (this.tor = torEtykiet(this.b, this.typ, Math.max(GILZA_E[1], R), this.maObc, ugiecie))
    if (!wid) return
    const od = o!.od ?? -(T.L + (R > GILZA_E[1] ? 2 * Math.PI * R * 0.97 : 0))
    const p = tor ? (s: number) => tor(s, T) : T.p
    const x = bokS ? (s: number) => -SZER / 2 + bok + bokS(s) : -SZER / 2 + bok
    this.tasma.ustaw(od, Math.min(T.druk, wystaje), p, x, posuw, pusta as RodzajB, SZER)
    this.wydruk.ustaw(Math.max(od, T.druk), Math.max(T.druk, wystaje), p, x, posuw, druk as RodzajB, SZER)
    this.rolka.visible = R > 0
    if (R > 0) {
      const { walc, boki } = this.rolkaCz
      const pel = R > GILZA_E[1] + 0.03
      walc.visible = pel
      walc.scale.set(1, R - 0.02, R - 0.02)
      boki.forEach((m) => {
        m.visible = pel
        const P = m.geometry.attributes.position as THREE.BufferAttribute
        const U = m.geometry.attributes.uv as THREE.BufferAttribute
        const n = P.count / 2
        for (let i = 0; i < n; i++) {
          const a = (i / (n - 1)) * Math.PI * 2
          ;[GILZA_E[1], R - 0.012].forEach((r, j) => {
            P.setXYZ(j * n + i, r * Math.cos(a), r * Math.sin(a), 0)
            U.setXY(j * n + i, 0.5 + (r * Math.cos(a)) / 14, 0.5 + (r * Math.sin(a)) / 14)
          })
        }
        P.needsUpdate = U.needsUpdate = true
      })
      this.rolka.position.x = bok
      this.rolka.rotation.x = posuw / Math.max(R, GILZA_E[1])
    }
  }
  /** taśma barwiąca („t”); null = bez taśmy */
  barwiaca(o: OpcjeTasmy | null) {
    this.rolkaT.visible = this.gilzaT.visible = this.blona.g.visible = this.srebrna.g.visible = false
    if (!o || this.typ !== 't') return
    const { rz = 1.95, rn = GILZA_T + 0.14, posuw = 0, zm = 0, zwis, srebro, rolka = true, gilza = true, folia = true, pz = [0, 0, 0], pn = [0, 0, 0] } = o
    const T = torTasmy(this.b, rz, rn)
    const kon = o.do ?? T.L + 3
    for (const [g, i, w, r, q] of [[this.rolkaT, 'dol', rolka, rz, pz], [this.gilzaT, 'gora', gilza, rn, pn]] as [THREE.Group, 'dol' | 'gora', boolean, number, V3][]) {
      const [z, y] = trzpien(this.b, i)
      g.visible = w
      g.position.set(q[0], y + q[1], z + q[2])
      g.rotation.x = -posuw / r
    }
    this.zwoje[0].scale.set(1, rz, rz)
    this.zwoje[0].visible = rz > GILZA_T + 0.02
    this.zwoje[1].scale.set(1, rn, rn)
    this.zwoje[1].visible = rn > GILZA_T + 0.02 && kon > T.L
    if (!folia) return
    const f = typeof zm === 'function' ? (s: number) => zm(s, T) : () => zm
    const ile = (s: number) => f(s) * gladko(0, 1.2, s) * (1 - gladko(T.L - 2, T.L - 0.2, s))
    const jest = zwis || typeof zm === 'function' || zm > 0.002
    // fałdy odstają od głowicy ku przodowi, nigdy w nią nie wchodzą
    const falda = (v: number) => Math.log(1 + Math.exp(14 * (0.5 * v + 0.03))) / 14
    const h = jest ? (x: number, s: number) => -ile(s) * falda(zmarszczka(x, posuw - s + T.druk)) + (zwis ? zwis(x, s) : 0) : undefined
    const a = o.od ?? -1
    const s1 = Math.min(kon, T.L + 3)
    const ciecie = srebro === undefined ? a : Math.max(a, Math.min(s1, srebro))
    if (srebro !== undefined) this.srebrna.ustaw(a, ciecie, T.p, -SZER_T / 2, SZER_T, h)
    this.blona.ustaw(ciecie, s1, T.p, -SZER_T / 2, SZER_T, h)
    void ZM_SKOS
  }
  /** żółte zatrzaski pociągnięte do siebie 0..1 */
  zatrzaskPociagnij(x: number) {
    this.zatrzaski.forEach((m) => (m.position.z = 0.32 * x))
  }
  /** słup światła z okienka czujnika: p = okienko, h = wysokość do etykiety (cm), moc 0..1 */
  promien(p: V3, h: number, kolor: string, moc: number) {
    if (!this.slup) {
      const k = plotno(4, 128)
      const c = k.getContext('2d')!
      const g = c.createLinearGradient(0, 128, 0, 0)
      g.addColorStop(0, 'rgba(255,255,255,1)')
      g.addColorStop(1, 'rgba(255,255,255,.28)')
      c.fillStyle = g
      c.fillRect(0, 0, 4, 128)
      const q = new THREE.CylinderGeometry(0.34, 0.2, 1, 32, 1, true)
      q.translate(0, 0.5, 0)
      this.slup = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ map: tekstura(k), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }))
      this.g.add(this.slup)
    }
    const m = this.slup.material as THREE.MeshBasicMaterial
    this.slup.visible = moc > 0.003
    this.slup.position.set(...p)
    this.slup.scale.set(1, Math.max(0.02, h), 1)
    m.color.set(kolor)
    m.opacity = 0.62 * moc
  }
  /** kawałek odcięty z taśmy: s0..s1 na torze (cm od wylotu), przesunięty o p i obrócony wokół osi x o rx względem własnego środka */
  odciete(i: number, s0: number, s1: number, o: { posuw?: number; druk?: Rodzaj; p?: V3; rx?: number; rz?: number; T?: Tor } = {}) {
    const { posuw = 0, druk = 'druk', p = [0, 0, 0], rx = 0, rz = 0, T = this.tor } = o
    const w = this.tasmy[i]
    w.ustaw(s0, s1, T.p, -SZER / 2, posuw, druk as RodzajB, SZER)
    const [cz, cy] = T.p((s0 + s1) / 2)
    w.g.rotation.set(rx, 0, rz)
    const c = new THREE.Vector3(0, cy, cz).applyEuler(w.g.rotation)
    w.g.position.set(p[0] - c.x, p[1] + cy - c.y, p[2] + cz - c.z)
    return w
  }
  /** wciśnięcie przycisku 0..1 */
  wcisnij(n: 'moc' | 'feed', x: number) {
    const m = this.klawisze[n]
    if (m) m.opacity = x
  }
  /** żar linii grzejnej 0..1 */
  zar(x: number, kolor = '#FF4A12') {
    for (const m of this.w.glowicaM) {
      m.emissive.set(kolor)
      m.emissiveIntensity = x
    }
  }
  private odslona(i: number, x0: number, x1: number) {
    const o = this.osad[i]
    if (!o) return
    const xa = Math.max(o.a, Math.min(o.b, x0))
    const xb = Math.max(o.a, Math.min(o.b, x1))
    const L = o.b - o.a
    o.m.visible = xb - xa > 0.02
    if (!o.m.visible) return
    o.m.position.x = xa
    o.m.scale.x = xb - xa
    // na wałku obraz biegnie wzdłuż osi, na głowicy w poprzek
    if (i === 2) {
      o.t.repeat.set(1, (xb - xa) / L)
      o.t.offset.set(0, (xa - o.a) / L)
    } else {
      o.t.repeat.set((xb - xa) / L, 1)
      o.t.offset.set((xa - o.a) / L, 0)
    }
  }
  /** osad na głowicy: zostaje na prawo od p i na lewo od l (cm od osi); bez argumentów albo null = czysto, brud(0, 0) = cała brudna */
  brud(p: number | null = null, l: number | null = null) {
    this.odslona(0, p ?? 99, 99)
    this.odslona(1, -99, l ?? -99)
  }
  /** klej na wałku na prawo od x (cm); null = czysty, −9 = cały brudny */
  brudnyWalek(x: number | null) {
    this.odslona(2, x ?? 99, 99)
  }
  /** środki złącz z tyłu w świecie */
  get zlacza(): Record<'usb' | 'lan' | 'zas', V3> {
    const z = this.b.Z((this.typ === 'd' ? 214 : 262.5) + 0.9)
    return { usb: [6.2, 1.58, z], lan: [4.4, 1.67, z], zas: [-0.84, 1.63, z] }
  }
  private wtyczka(n: 'usb' | 'lan' | 'zas', x: number | null, ogon?: V3[], odsun = 7) {
    const g = this.wtyki[n]
    const kb = this.kable[n]
    if (!g) return
    g.visible = kb.m.visible = x !== null
    if (x === null) return
    const [px, py, pz] = this.zlacza[n]
    const z = pz - (n === 'zas' ? 0.05 : 0.12) - odsun * (1 - x)
    g.position.set(px, py, z)
    const z1 = z - { usb: 2.4, lan: 1.6, zas: 2.2 }[n]
    const pocz: V3[] = [[px, py, z1 + 0.05], [px, py, z1 - 1.2]]
    kb.ustaw(ogon?.length ? [...pocz, [px, py - 0.2, z1 - 3], ...ogon] : [...pocz, [px - 0.3, 0.7, z1 - 4], [px - 1, 0.3, z1 - 9], [px - 2, 0.3, z1 - 30], [px - 3, 0.3, z1 - 80]], 0.5)
  }
  /** kable z tyłu: x = 0..1 wsunięcia wtyczki, null = bez kabla; ogon = dalsze punkty kabla w świecie */
  zasilanie(x: number | null, ogon?: V3[]) {
    this.wtyczka('zas', x, ogon)
  }
  usb(x: number | null, ogon?: V3[]) {
    this.wtyczka('usb', x, ogon)
  }
  /** diody gniazda sieciowego: zielona i żółta 0..1 */
  lan(x: number | null, diody: boolean | [number, number] = false, ogon?: V3[]) {
    this.wtyczka('lan', x, ogon)
    const d = typeof diody === 'boolean' ? (diody ? [1, 1] : [0, 0]) : diody
    this.lanM.forEach((m, i) => m.color.set('#2A2F2C').lerp(new THREE.Color(i ? '#FFB01F' : '#2CE05A'), d[i]))
  }

  // ───────────── wielkie słowo za drukarką (jak w serii ZT610)
  private noweHaslo(tx: string) {
    const R = 800
    const M = 70
    const ustaw = (c: CanvasRenderingContext2D) => {
      c.fillStyle = '#FFFFFF'
      c.textAlign = 'left'
      c.textBaseline = 'alphabetic'
      c.font = `800 ${R}px InterHC, Inter, Arial, sans-serif`
      ;(c as unknown as { letterSpacing: string }).letterSpacing = '-20px'
    }
    const c0 = plotno(8, 8).getContext('2d')!
    ustaw(c0)
    const ODSTEP: Record<string, number> = { GŁ: 40, ŁO: 8, ŁA: 10, ÓW: 14, WN: 10, '11': 26, '31': 10, '41': 10, T1: 10, TO: 12, OP: 8, RO: 8, CO: 6, DR: 6, OU: 6 }
    const szer = (x: string) => c0.measureText(x).width
    let dod = 0
    const L = [...tx].map((l, i) => {
      if (i) dod += ODSTEP[tx[i - 1] + l] ?? 0
      return { l, x: szer(tx.slice(0, i + 1)) - szer(l) + dod }
    })
    const m0 = c0.measureText(tx)
    const pier = c0.measureText(tx[0]).actualBoundingBoxLeft
    const ost = L[L.length - 1]
    const cap = c0.measureText('H').actualBoundingBoxAscent
    const gora = Math.ceil(m0.actualBoundingBoxAscent) + M
    const ink = pier + ost.x + c0.measureText(ost.l).actualBoundingBoxRight
    const k = plotno(Math.ceil(ink) + 2 * M, gora + Math.ceil(Math.max(0, m0.actualBoundingBoxDescent)) + M)
    const c = k.getContext('2d')!
    ustaw(c)
    for (const { l, x } of L) c.fillText(l, M + pier + x, gora)
    for (const [x, y, w, h] of [[0, 0, k.width, 2], [0, k.height - 2, k.width, 2], [0, 0, 2, k.height], [k.width - 2, 0, 2, k.height]])
      if (c.getImageData(x, y, w, h).data.some((v, i) => i % 4 === 3 && v > 0)) throw new Error(`Napis „${tx}” wychodzi poza płótno`)
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tekstura(k), transparent: true, toneMapped: false, depthWrite: false }))
    m.renderOrder = -2
    this.g.add(m)
    const q = { m, w: k.width / cap, h: k.height / cap, dy: (gora - cap / 2 - k.height / 2) / cap, szer: ink / cap }
    this.hasla.set(tx, q)
    return q
  }
  szerHasla(tx: string) {
    return (this.hasla.get(tx) ?? this.noweHaslo(tx)).szer
  }
  /** wielkie słowo: poz = środek wersalików, h = ich wysokość w cm, obrY = obrót do kamery */
  haslo(tx: string, poz: V3, h: number, obrY: number, kolor: string, kryc = 1) {
    const q = this.hasla.get(tx) ?? this.noweHaslo(tx)
    const mt = q.m.material as THREE.MeshBasicMaterial
    q.m.visible = kryc > 0.003
    q.m.position.set(poz[0], poz[1] + q.dy * h, poz[2])
    q.m.scale.set(q.w * h, q.h * h, 1)
    q.m.rotation.set(0, obrY, 0)
    mt.color.set(kolor)
    mt.opacity = kryc
    return q.m
  }

  zeruj() {
    super.zeruj()
    if (!this.gotowe || !this.seria) return
    this.g.position.set(0, 0, 0)
    this.g.rotation.set(0, 0, 0)
    this.g.visible = this.klapa.visible = this.baza.visible = true
    this.klapa.position.set(0, this.b.O.zaw.o[1] / 10, this.b.Z(this.b.O.zaw.o[0]))
    this.baza.position.set(0, 0, 0)
    this.prowadnice(SZER / 2 + 0.03)
    this.w.czujnik.position.x = WN[this.typ].czuj / 10
    this.w.wal.rotation.set(0, 0, 0)
    this.w.wal.visible = true
    if (this.w.wozek) this.w.wozek.visible = true
    this.w.trzpienie.forEach((t) => t.rotation.set(0, 0, 0))
    this.zatrzaskPociagnij(0)
    this.zar(0)
    this.wydruk.barwa(1)
    this.wydruk.gestosc()
    this.wydruk.martwe()
    this.wydruk.kreski(0)
    this.tasma.barwa(1)
    this.tasma.g.position.set(0, 0, 0)
    this.cienRolki(1)
    this.wydruk.g.position.set(0, 0, 0)
    this.tasmy.forEach((t) => {
      t.g.visible = false
      t.g.position.set(0, 0, 0)
      t.g.rotation.set(0, 0, 0)
      t.g.scale.set(1, 1, 1)
      t.barwa(1)
      t.gestosc()
      t.martwe()
      t.kreski(0)
    })
    this.obetnij(false)
    this.rolka.rotation.set(0, 0, 0)
    {
      const [z, y] = osRolki(this.b, this.typ)
      this.rolka.position.set(0, y, z)
    }
    this.etykiety()
    this.kalka.position.set(0, 0, 0)
    this.barwiaca({})
    this.brud(null)
    this.brudnyWalek(null)
    this.patyczek.visible = false
    if (this.slup) this.slup.visible = false
    this.patyczek.rotation.set(0, 0, 0)
    this.wcisnij('moc', 0)
    this.wcisnij('feed', 0)
    this.zasilanie(null)
    this.usb(null)
    this.lan(null)
    this.hasla.forEach((q) => (q.m.visible = false))
    this.dod.zeruj()
    this.poZeruj.forEach((f) => f())
  }
}

const wersjaEth = (w: Wersja) => w.startsWith('ZD230')

/** etykiety z serii ZT610 i dwa rodzaje złego wydruku: przesunięty (druk wchodzi na przerwę) i zniekształcony (ściśnięty) */
export const rysujRodzaj = (k: HTMLCanvasElement, r: Rodzaj, wierzch: boolean, szer: number) => {
  const c = k.getContext('2d')!
  if (r === 'raport' || r === 'rapsiec' || r === 'rapzera') {
    rysujTasme(c, 'puste', wierzch, szer)
    if (wierzch) rysujRaport(c, k.width, r)
    return
  }
  if (r !== 'przesuniety' && r !== 'znieksztalcony') return rysujTasme(c, r, wierzch, szer)
  rysujTasme(c, 'puste', wierzch, szer)
  if (!wierzch) return
  // sam druk: etykieta z drukiem na przezroczystym tle, przesunięta albo ściśnięta
  const d = plotno(k.width, k.height)
  const q = d.getContext('2d')!
  rysujTasme(q, 'druk', true, szer)
  const I = q.getImageData(0, 0, d.width, d.height)
  for (let i = 0; i < I.data.length; i += 4) {
    const l = (I.data[i] * 0.3 + I.data[i + 1] * 0.6 + I.data[i + 2] * 0.1) / 255
    I.data[i] = 21
    I.data[i + 1] = 23
    I.data[i + 2] = 26
    I.data[i + 3] = Math.max(0, Math.min(255, (0.62 - l) * 520))
  }
  q.putImageData(I, 0, 0)
  if (r === 'przesuniety') {
    const dy = 0.4 * k.height
    c.drawImage(d, 0, dy)
    c.drawImage(d, 0, dy - k.height)
  } else c.drawImage(d, 0, 0, d.width, d.height, 0, 0.06 * k.height, k.width, 0.52 * k.height)
}

/** raport konfiguracji: układ jak na wydruku Zebry (wartość po lewej, nazwa po prawej), wiersze według tabeli z instrukcji ZD200 */
const rysujRaport = (c: CanvasRenderingContext2D, w: number, r: 'raport' | 'rapsiec' | 'rapzera') => {
  const u = w / 10.2 // px na cm
  const siec = r !== 'raport'
  const ip = r === 'rapzera' ? '000.000.000.000' : '192.168.1.45'
  const W: [string, string][] = siec
    ? [['WIRED', 'PRIMARY NETWORK'], ['ALL', 'IP PROTOCOL'], [ip, 'IP ADDRESS'], [r === 'rapzera' ? '000.000.000.000' : '255.255.255.0', 'SUBNET'], [r === 'rapzera' ? '000.000.000.000' : '192.168.1.1', 'GATEWAY'], ['9100', 'BASE RAW PORT']]
    : [['+10.0', 'DARKNESS'], ['4.0 IPS', 'PRINT SPEED'], ['TEAR OFF', 'PRINT MODE'], ['GAP/NOTCH', 'MEDIA TYPE'], ['NORMAL MODE', 'COMMUNICATIONS'], ['832', 'PRINT WIDTH'], ['406', 'LABEL LENGTH']]
  c.fillStyle = '#15171A'
  c.textBaseline = 'alphabetic'
  const f = (g: number, h: number) => `${g} ${h * u}px "Courier New", Menlo, monospace`
  c.textAlign = 'center'
  c.font = f(700, 0.5)
  c.fillText(siec ? 'NETWORK CONFIGURATION' : 'PRINTER CONFIGURATION', w / 2, 0.86 * u, w - u)
  c.fillRect(0.55 * u, 1.04 * u, w - 1.1 * u, 0.05 * u)
  c.textAlign = 'left'
  const dy = siec ? 0.62 : 0.55
  W.forEach(([a, b], i) => {
    const y = (1.62 + i * dy) * u
    c.font = f(700, siec && i === 2 ? 0.5 : 0.44)
    c.fillText(a, 0.6 * u, y)
    c.font = f(600, siec && i === 2 ? 0.5 : 0.42)
    c.fillText(b, 5.75 * u, y)
  })
}
