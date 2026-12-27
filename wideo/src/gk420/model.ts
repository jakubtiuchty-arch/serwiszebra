import * as THREE from 'three'
import { odm, type Odm, type Panel, type Typ, type V3, type Wersja } from './odm'
import * as GK from './zewn-gk'
import * as GC from './zewn-gc'
import type { Bryla as BK } from './skorupa-gk'
import type { Bryla as BC } from './skorupa-gc'
import { OPIS, bryla, type Bryla } from './skorupa'
import { WOZ, type Wnetrze } from './wnetrze'

// Drukarki biurkowe Zebra GK420 i GC420 w wersji termicznej („d”) i z taśmą barwiącą („t”), w centymetrach: x w prawo, y w górę,
// z do przodu. Bryły z rysunków wymiarowych Zebry (skorupa-gk.ts, skorupa-gc.ts), wygląd zewnętrzny w zewn-gk.ts i zewn-gc.ts,
// wnętrza w wnetrze-gk.ts i wnetrze-gc.ts. Na klapie jest jedna dioda stanu i jeden przycisk (wysuw), włącznik jest z tyłu.

export type { Wersja }
export type Obrazy = { zebra: HTMLImageElement }
export const ZIELONY = '#8BE03A'
export const CZERWONY = '#FF2A1F'
export const ZOLTY = '#FFB01F'
export const PAN: Record<Odm, Panel> = { gkd: GK.PAN.d, gkt: GK.PAN.t, gcd: GC.PAN.d, gct: GC.PAN.t }

export class Drukarka {
  g = new THREE.Group()
  /** klapa obraca się wokół zawiasu */
  klapa = new THREE.Group()
  baza = new THREE.Group()
  readonly typ: Typ
  readonly odm: Odm
  readonly b: Bryla
  diodaM!: THREE.MeshBasicMaterial
  poswiata!: THREE.MeshBasicMaterial
  /** części klapy we współrzędnych zamkniętej drukarki */
  readonly klapaW = new THREE.Group()
  /** kawałek powierzchni góry klapy: x w cm, zr w mm, uniesiony o h */
  naKlapie!: (x0: number, x1: number, zr0: number, zr1: number, h: number, ns?: number) => THREE.BufferGeometry
  mat!: { obud: THREE.Material; lustro: THREE.Material; czarny: THREE.Material; zolty: THREE.Material }
  /** klawisze zatrzasków po bokach klapy: [prawy, lewy] */
  readonly zatrzaski: THREE.Object3D[] = []
  /** kołyska włącznika z tyłu: ustawia bryła (zewn-gk.ts, zewn-gc.ts) */
  ustawWlacznik?: (x: number) => void
  /** blokada pokrywy (tylko GC420t): ustawia wnętrze (wnetrze-gc.ts) */
  ustawBlokade?: (u: number) => void
  readonly w: Wnetrze

  constructor(obrazy: Obrazy, readonly wersja: Wersja = 'GK420d', readonly seria = false) {
    this.odm = odm(wersja)
    this.typ = this.odm.slice(-1) as Typ
    const b = (this.b = bryla(this.odm))
    const { O, Z } = b
    const [hz, hy] = [Z(O.zaw.o[0]), O.zaw.o[1] / 10]
    this.klapa.position.set(0, hy, hz)
    this.klapaW.position.set(0, -hy, -hz)
    this.klapa.add(this.klapaW)
    this.g.add(this.baza, this.klapa)
    this.w = this.odm.startsWith('gk') ? GK.zewnetrze(this, b as BK, obrazy) : GC.zewnetrze(this, b as BC, obrazy)
    this.zeruj()
  }

  /** dioda stanu: kolor i moc 0–1 */
  dioda(kolor = ZIELONY, moc = 1) {
    const zg = new THREE.Color('#56605A')
    this.diodaM.color.copy(zg).lerp(new THREE.Color(kolor).multiplyScalar(1.25), moc)
    this.poswiata.color.set(kolor)
    this.poswiata.opacity = 0.55 * moc
  }
  /** 0 = zamknięta, 1 = otwarta do końca */
  otworz(k: number) {
    this.klapa.rotation.x = (-OPIS[this.odm].zaw.kat * k * Math.PI) / 180
    if (this.w) this.w.pas.position.y = -0.3 * Math.min(1, k * 20)
    if (this.w?.wozek) this.w.wozek.rotation.x = (WOZ[this.odm].kat * (1 - k) * Math.PI) / 180
  }
  /** uchwyty rolki: odległość ścianki od osi w cm (połowa szerokości rolki) */
  prowadnice(w: number) {
    this.w.prowL.position.x = -w
    this.w.prowP.position.x = w
  }
  /** włącznik z tyłu: 1 = włączony, 0 = wyłączony */
  wlacznik(x: number) {
    this.ustawWlacznik?.(x)
  }
  /** blokada, która podpiera otwartą pokrywę (tylko GC420t): 0 = podpiera, 1 = wciśnięta */
  blokada(u: number) {
    this.ustawBlokade?.(u)
  }
  zeruj() {
    this.prowadnice(5.4)
    this.dioda(ZIELONY, 0)
    this.otworz(0)
  }
}
