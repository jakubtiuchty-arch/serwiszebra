import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { V3 } from '../hc100/silnik'
import { SKOK, Wstega, type Rodzaj as RodzajB, type Teks } from '../zt610/model'
import { Blona, plotno, tekstura, walec, zmarszczka } from '../zt231/model'
import { Kabel } from '../zt231/dodatki'
import { SZER, SZER_T, rysujRodzaj, type OpcjeEtykiet, type OpcjeTasmy, type Rodzaj } from '../zd220/film'
import { RW, WN } from '../zd220/wnetrze'
import { Drukarka, type Obrazy, type Uklad, type Wersja } from './model'
import { Dodatki } from './dodatki'
import { GILZA_E, GILZA_T, LIN_T, ROLKA_R, osRolki, torEtykiet, torTasmy, trzpien, type Tor } from './etykiety'
import { Opcje } from './opcje'
import { ZLACZA } from './tyl'
import type { StanDotyku, StanWysw } from './ekrany'

// ZD620/ZD621 do filmów „jedna usterka = jeden film”: do zaakceptowanego modelu dochodzą etykiety z rolką, taśma barwiąca („t”),
// kable, osady, patyczek, wciskane klawisze i wielkie słowa. Sam model (model.ts) się tu nie zmienia, a opcje fabryczne
// (obcinak, odklejak, bateria, „media dancer”) są w opcje.ts jako d.op. Typy etykiet i taśmy wspólne z ZD220/ZD230.

export { SKOK, SZER, SZER_T, type OpcjeEtykiet, type OpcjeTasmy, type Rodzaj, type Tor }
/** wszystkie klawisze panelu: LCD ma dodatkowo strzałki, ✓ i dwa klawisze pod ekranem */
export type Klawisz = 'moc' | 'pauza' | 'feed' | 'anuluj' | 'gora' | 'dol' | 'lewo' | 'prawo' | 'ok' | 'lewyDolny' | 'prawyDolny'
export type Zlacze = 'usb' | 'lan' | 'zas' | 'host' | 'com'
/** wtyczka: długość osłony i o ile jej czoło jest cofnięte od płyty tyłu (cm) */
const WT: Record<Zlacze, { dl: number; od: number }> = { usb: { dl: 2.4, od: 0.12 }, lan: { dl: 1.6, od: 0.12 }, zas: { dl: 2.2, od: 0.05 }, host: { dl: 2.8, od: 0.12 }, com: { dl: 3.4, od: 0.56 } }

const gladko = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

/** do odklejaka: sam podkład bez etykiet i sama etykieta z drukiem bez podkładu */
export type RodzajO = 'podklad' | 'odklejona'
const rysujRodzaj62 = (k: HTMLCanvasElement, r: Rodzaj | RodzajO, wierzch: boolean, szer: number) => {
  if (r !== 'podklad' && r !== 'odklejona') return rysujRodzaj(k, r, wierzch, szer)
  const c = k.getContext('2d')!
  const [W, H] = [k.width, k.height]
  if (r === 'podklad') return rysujRodzaj(k, 'puste', false, szer)
  rysujRodzaj(k, 'druk', wierzch, szer)
  if (!wierzch) {
    c.fillStyle = '#F1EFE8'
    c.fillRect(0, 0, W, H)
  }
  // wymiary etykiety na taśmie jak w rysujTasme (zt610/model): 2 mm od brzegu i 1,5 mm od granicy skoku
  const u = W / szer
  c.globalCompositeOperation = 'destination-in'
  c.beginPath()
  c.roundRect(0.2 * u, 0.15 * u, W - 0.4 * u, H - 0.3 * u, 0.16 * u)
  c.fill()
  c.globalCompositeOperation = 'source-over'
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
  /** opcje fabryczne: obcinak, odklejak, bateria, „media dancer” */
  op!: Opcje
  patyczek = new THREE.Group()
  private slup?: THREE.Mesh
  private osad: { m: THREE.Mesh; t: THREE.Texture; a: number; b: number }[] = []
  private wcisk: Record<string, { g: THREE.Group; n: V3; gl: number; m: THREE.MeshPhysicalMaterial[]; k: THREE.Color[] }> = {}
  private wtyki: Record<string, THREE.Group> = {}
  private kable: Record<string, Kabel> = {}
  private hasla = new Map<string, { m: THREE.Mesh; w: number; h: number; dy: number; szer: number }>()
  dod!: Dodatki
  /** stan etykiet ustawiony ostatnio: do kamer i podpisów */
  tor!: Tor
  private maObc = false
  private otw = 0
  /** ostatnie ustawienie etykiet (null = brak albo domyślne po zeruj) */
  etO: (OpcjeEtykiet & { T?: Tor }) | null = null
  /** gotowe obrazy ekranu: stany zmieniają się co klatkę (zeruj → główny → komunikat), a rysowanie i wysyłka tekstury jest droga */
  private ekrany = new Map<string, THREE.CanvasTexture>()

  constructor(obrazy: Obrazy, wersja: Wersja = 'ZD621d', uklad?: Uklad, seria = false) {
    super(obrazy, wersja, uklad, seria)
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
          rysujRodzaj62(k, r, w, szer)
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

    // ── klawisze: każdy dostaje własną kopię materiałów, żeby wciśnięty mógł ściemnieć sam
    for (const q of this.panel.klaw) {
      const g = this.klawisze[q.id]
      const [a, c] = [this.naPanelu(q.o[0], q.o[1], 0), this.naPanelu(q.o[0], q.o[1], 1)]
      const m = g.children.map((s) => {
        const x = ((s as THREE.Mesh).material as THREE.MeshPhysicalMaterial).clone()
        ;(s as THREE.Mesh).material = x
        return x
      })
      this.wcisk[q.id] = { g, n: [c[0] - a[0], c[1] - a[1], c[2] - a[2]], gl: this.uklad === 'dotyk' ? 0.1 : 0.05, m, k: m.map((x) => x.color.clone()) }
    }

    // ── kable z tyłu: zasilanie, USB, Ethernet, USB Host i RS-232 (złącza według tyl.ts)
    {
      const wtyk = (nazwa: Zlacze, w: number, h: number, kol: THREE.Material, r: number, rog = 0.15) => {
        const g = new THREE.Group()
        const { dl } = WT[nazwa]
        this.g.add(g)
        siatka(new RoundedBoxGeometry(w, h, dl, 3, rog), kol, g).position.z = -dl / 2
        const kb = new Kabel(r, kol, 90, 12)
        this.g.add(kb.m)
        this.wtyki[nazwa] = g
        this.kable[nazwa] = kb
        return g
      }
      const czar = plast('#17181A', 0.5, 0.1)
      const met = new THREE.MeshPhysicalMaterial({ color: '#C5CACE', metalness: 0.9, roughness: 0.3 })
      siatka(new RoundedBoxGeometry(0.8, 0.72, 0.9, 2, 0.06), met, wtyk('usb', 1.25, 1.15, czar, 0.24)).position.z = 0.4
      siatka(walec(0.27, 0, 0.9, 0, 0, 28, 0.04).rotateY(-Math.PI / 2), met, wtyk('zas', 1.0, 1.0, czar, 0.2))
      siatka(new RoundedBoxGeometry(1.0, 0.74, 1.0, 2, 0.05), plast('#CFE0F2', 0.25, 0.6), wtyk('lan', 1.12, 0.86, plast('#3C86D6', 0.45, 0.1), 0.24)).position.z = 0.4
      siatka(new RoundedBoxGeometry(0.46, 1.2, 0.9, 2, 0.05), met, wtyk('host', 0.85, 1.7, plast('#2B3036', 0.5, 0.1), 0.2, 0.2)).position.z = 0.4
      const c = wtyk('com', 3.3, 1.36, plast('#3B4045', 0.55, 0.1), 0.28, 0.22)
      siatka(new RoundedBoxGeometry(1.9, 1.06, 0.5, 2, 0.12), met, c).position.z = 0.1
      for (const x of [-1.25, 1.25]) {
        const s = siatka(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 24), plast('#23272B', 0.5, 0.1), c)
        s.rotation.x = Math.PI / 2
        s.position.set(x, 0, -3.5)
      }
    }
    this.op = new Opcje(this)
    this.dod = new Dodatki(this)
  }

  // ───────────── stany do filmów

  ekran(s: StanDotyku | StanWysw, jasnosc = 0.8) {
    if (!this.gotowe || !this.ekranM) return super.ekran(s, jasnosc)
    this.ekranM.emissiveMap = this.obrazEkranu(s)
    this.ekranM.emissiveIntensity = jasnosc
  }
  /** jeden ekran przechodzi w drugi: x = 0 → a, 1 → b */
  ekranZmiana(a: StanDotyku | StanWysw, b: StanDotyku | StanWysw, x: number, jasnosc = 0.8) {
    const q = Math.round(Math.max(0, Math.min(1, x)) * 10) / 10
    if (q <= 0 || q >= 1 || !this.ekranM) return this.ekran(q >= 1 ? b : a, jasnosc)
    const [ta, tb] = [this.obrazEkranu(a), this.obrazEkranu(b)]
    this.ekranM.emissiveMap = this.pamEkranu(`${JSON.stringify(a)}>${JSON.stringify(b)}|${q}`, (k) => {
      const c = k.getContext('2d')!
      c.drawImage(ta.image as HTMLCanvasElement, 0, 0)
      c.globalAlpha = q
      c.drawImage(tb.image as HTMLCanvasElement, 0, 0)
    })
    this.ekranM.emissiveIntensity = jasnosc
  }
  private pamEkranu(kl: string, rys: (k: HTMLCanvasElement) => void): THREE.CanvasTexture {
    let t = this.ekrany.get(kl)
    if (t) this.ekrany.delete(kl) // najdawniej używany zostaje na początku
    else {
      if (this.ekrany.size >= 26) {
        const [k0, t0] = this.ekrany.entries().next().value!
        t0.dispose()
        this.ekrany.delete(k0)
      }
      const k = plotno(this.ekranK!.width, this.ekranK!.height)
      rys(k)
      t = tekstura(k) as THREE.CanvasTexture
    }
    this.ekrany.set(kl, t)
    return t
  }
  private obrazEkranu(s: StanDotyku | StanWysw) {
    return this.pamEkranu(JSON.stringify(s), (k) => {
      this.ekranK = k
      this.ekranKl = ''
      super.ekran(s)
    })
  }
  otworz(k: number) {
    super.otworz(k)
    // „t”: zamknięta klapa przyciska taśmę do szczeliny wylotu, otwarta ją puszcza; etykiety ustawione wcześniej układają się od nowa
    const f = gladko(0, 0.07, this.otw ?? 0)
    this.otw = k
    if (this.typ === 't' && this.etO && gladko(0, 0.07, k) !== f) {
      const w = this.wydruk.g.visible
      this.etykiety(this.etO)
      this.wydruk.g.visible = w
    }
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
      m.scale.y = Math.max(0.001, 1 - x)
      m.visible = x < 1
    })
  }
  /** moduł obcinaka zamontowany; noz 0 = schowany, 1 = opuszczony na etykietę; wołać przed d.etykiety */
  obetnij(widac: boolean, noz = 0) {
    this.maObc = widac
    this.op.obcinak(widac, noz)
  }
  /** etykiety od rolki do wylotu; null = bez etykiet */
  /** T = własna droga (np. torOpcji przy odklejaku) zamiast wyjścia przez szczelinę */
  etykiety(o: (OpcjeEtykiet & { T?: Tor }) | null = {}) {
    this.etO = o
    const wid = !!o
    this.tasma.g.visible = this.wydruk.g.visible = this.rolka.visible = false
    const { posuw = 0, wystaje = 1.2, ugiecie = 1, druk = 'druk', pusta = 'puste', bok = 0, bokS, R = ROLKA_R[this.typ], tor } = o ?? {}
    const T = (this.tor = o?.T ?? torEtykiet(this.b, this.typ, Math.max(GILZA_E[1], R), this.maObc, ugiecie, gladko(0, 0.07, this.otw)))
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
  odciete(i: number, s0: number, s1: number, o: { posuw?: number; druk?: Rodzaj | RodzajO; p?: V3; rx?: number; rz?: number; T?: Tor } = {}) {
    const { posuw = 0, druk = 'druk', p = [0, 0, 0], rx = 0, rz = 0, T = this.tor } = o
    const w = this.tasmy[i]
    w.ustaw(s0, s1, T.p, -SZER / 2, posuw, druk as RodzajB, SZER)
    const [cz, cy] = T.p((s0 + s1) / 2)
    w.g.rotation.set(rx, 0, rz)
    const c = new THREE.Vector3(0, cy, cz).applyEuler(w.g.rotation)
    w.g.position.set(p[0] - c.x, p[1] + cy - c.y, p[2] + cz - c.z)
    return w
  }
  /** wciśnięcie klawisza 0..1: wchodzi w panel i ciemnieje; klawisza, którego ten panel nie ma, nie rusza */
  wcisnij(n: Klawisz, x: number) {
    const q = this.wcisk[n]
    if (!q) return
    q.g.position.set(-q.n[0] * q.gl * x, -q.n[1] * q.gl * x, -q.n[2] * q.gl * x)
    q.m.forEach((m, i) => m.color.copy(q.k[i]).multiplyScalar(1 - 0.42 * x))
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
  get zlacza(): Record<Zlacze, V3> {
    const p = (q: { x: number; y: number }): V3 => [q.x / 10, q.y / 10, this.b.Z(this.tyl.zr(q.y) + 0.9)]
    return { usb: p(ZLACZA.usb), lan: p(ZLACZA.eth), zas: p(ZLACZA.dc), host: p(ZLACZA.host), com: p(ZLACZA.com) }
  }
  private wtyczka(n: Zlacze, x: number | null, ogon?: V3[], odsun = 7) {
    const g = this.wtyki[n]
    const kb = this.kable[n]
    if (!g) return
    g.visible = kb.m.visible = x !== null
    if (x === null) return
    const [px, py, pz] = this.zlacza[n]
    const z = pz - WT[n].od - odsun * (1 - x)
    g.position.set(px, py, z)
    const z1 = z - WT[n].dl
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
  /** pamięć albo klawiatura w gnieździe USB Host */
  host(x: number | null, ogon?: V3[]) {
    this.wtyczka('host', x, ogon)
  }
  /** kabel szeregowy RS-232 */
  com(x: number | null, ogon?: V3[]) {
    this.wtyczka('com', x, ogon)
  }
  /** diody gniazda sieciowego: zielona i żółta 0..1 */
  lan(x: number | null, diody: boolean | [number, number] = false, ogon?: V3[]) {
    this.wtyczka('lan', x, ogon)
    const d = typeof diody === 'boolean' ? (diody ? [1, 1] : [0, 0]) : diody
    this.tyl.diodyLan(2 * d[0], 2 * d[1])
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
    this.etO = null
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
    this.op.zeruj()
    this.obetnij(false)
    this.rolka.rotation.set(0, 0, 0)
    {
      const [z, y] = osRolki(this.b, this.typ)
      this.rolka.position.set(0, y, z)
    }
    this.etykiety()
    this.etO = null
    this.kalka.position.set(0, 0, 0)
    this.barwiaca({})
    this.brud(null)
    this.brudnyWalek(null)
    this.patyczek.visible = false
    if (this.slup) this.slup.visible = false
    this.patyczek.rotation.set(0, 0, 0)
    for (const q of this.panel.klaw) this.wcisnij(q.id as Klawisz, 0)
    this.zasilanie(null)
    this.usb(null)
    this.host(null)
    this.com(null)
    this.lan(null)
    this.hasla.forEach((q) => (q.m.visible = false))
    this.dod.zeruj()
    this.poZeruj.forEach((f) => f())
  }
}
