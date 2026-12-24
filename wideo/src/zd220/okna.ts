import { staticFile } from 'remotion'
import * as THREE from 'three'
import type { V3 } from '../hc100/silnik'
import { OUT, k, lerp } from '../hc100/wspolne'
import type { Kl } from '../zt231/Film'

// Prawdziwe okna programów na ekranie monitora (Jakub 23.12.2026: „muszą być prawdziwe zdjęcia Zebra Setup Utilities i każdego innego programu”).
// Pliki w docs/youtube/zd220-okna/: zrzuty Zebry i Windows przycięte do krawędzi okna, z cieniem na przezroczystym marginesie.
// Nazwa modelu w oknach jest podmieniona na model z filmu; reszta okna bez zmian.

/** gdzie stoi monitor na stanowisku z komputerem */
export const MON_POZ: V3 = [52, 0, -9]
/** punkt ekranu monitora (jednostki 1840 × 1080) w świecie */
export const naMonitorze = (u: number, v: number, poz: V3 = MON_POZ, obrY = 0): V3 => {
  const [x, y, z] = [(u / 1840 - 0.5) * 46, 24.5 + (0.5 - v / 1080) * 27, 0.8]
  return [poz[0] + x * Math.cos(obrY) + z * Math.sin(obrY), poz[1] + y, poz[2] - x * Math.sin(obrY) + z * Math.cos(obrY)]
}

/** szerokość okna w pliku i margines na cień (px) */
export const OKNO_W = 2400
const MARG = 160
/** strona serwis-zebry.pl/sterowniki: szerokość pliku (bez marginesu) */
export const STRONA_W = 2600

export type Warstwa = {
  /** nazwa pliku bez .png */
  img: string
  /** lewy górny róg okna i jego szerokość w jednostkach ekranu 1840 × 1080 */
  x: number
  y: number
  w: number
  /** wielkość 0..1 względem punktu piv (jednostki ekranu; domyślnie środek okna) */
  skala?: number
  piv?: [number, number]
  /** krycie 0..1 */
  moc?: number
  /** tylko ten wycinek okna, w pikselach pliku bez marginesu: [lewy, górny, prawy, dolny] */
  wyt?: [number, number, number, number]
}
export type Ekran = { warstwy: Warstwa[] }

const OBRAZY = new Map<string, HTMLImageElement>()
/** wczytuje pliki okien przed pierwszą klatką */
export const wczytajOkna = (lista: string[]) =>
  Promise.all(
    lista.filter((n) => !OBRAZY.has(n)).map(
      (n) =>
        new Promise<void>((ok, zle) => {
          const i = new Image()
          i.onload = () => { OBRAZY.set(n, i); ok() }
          i.onerror = () => zle(new Error(`brak okna zd220-okna/${n}.png`))
          i.src = staticFile(`zd220-okna/${n}.png`)
        })
    )
  )

/** okna na ekranie monitora: płaskie warstwy tuż przed ekranem, przycięte do jego krawędzi */
export class Okna {
  g = new THREE.Group()
  private M: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = []
  private T = new Map<string, THREE.Texture>()
  private tekstura(n: string) {
    let t = this.T.get(n)
    if (!t) {
      const i = OBRAZY.get(n)
      if (!i) throw new Error(`Okno „${n}” nie zostało wczytane (dopisz je do listy okna w utworzFilm)`)
      t = new THREE.Texture(i)
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 16
      t.needsUpdate = true
      this.T.set(n, t)
    }
    return t
  }
  private siatka(i: number) {
    while (this.M.length <= i) {
      const q = new THREE.BufferGeometry()
      q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3))
      q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(8), 2))
      q.setIndex([0, 2, 1, 1, 2, 3])
      const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }))
      m.frustumCulled = false
      m.renderOrder = 1 + this.M.length
      // nowa warstwa jest ukryta, dopóki nie dostanie obrazu: narysowana wcześniej (okno jeszcze poza ekranem) zostawała biała do końca pracy tej karty renderu i okno mrugało
      m.visible = false
      this.g.add(m)
      this.M.push(m)
    }
    return this.M[i]
  }
  ustaw(L: Warstwa[]) {
    this.M.forEach((m) => (m.visible = false))
    L.forEach((q, i) => {
      const { skala = 1, moc = 1 } = q
      if (skala <= 0.001 || moc <= 0.003) return
      const m = this.siatka(i)
      const t = this.tekstura(q.img)
      const im = t.image as HTMLImageElement
      const str = im.width === STRONA_W
      const mg = str ? 0 : MARG
      const j = q.w / (str ? STRONA_W : OKNO_W) // jednostki ekranu na piksel pliku
      const [u0, v0, u1, v1] = q.wyt ?? [-mg, -mg, im.width - mg, im.height - mg]
      const [px, py] = q.piv ?? (q.wyt ? [q.x + (j * (u0 + u1)) / 2, q.y + (j * (v0 + v1)) / 2] : [q.x + q.w / 2, q.y + (j * (im.height - 2 * mg)) / 2])
      const naX = (u: number) => px + (q.x + u * j - px) * skala
      const naY = (v: number) => py + (q.y + v * j - py) * skala
      const X = [Math.max(0, naX(u0)), Math.min(1840, naX(u1))]
      const Y = [Math.max(0, naY(v0)), Math.min(1080, naY(v1))]
      if (X[1] <= X[0] || Y[1] <= Y[0]) return
      const zU = (x: number) => ((px + (x - px) / skala - q.x) / j + mg) / im.width
      const zV = (y: number) => 1 - ((py + (y - py) / skala - q.y) / j + mg) / im.height
      const P = m.geometry.attributes.position as THREE.BufferAttribute
      const U = m.geometry.attributes.uv as THREE.BufferAttribute
      Y.forEach((y, a) => X.forEach((x, b) => {
        P.setXYZ(2 * a + b, (x / 1840 - 0.5) * 46, 24.5 + (0.5 - y / 1080) * 27, 0.774 + 0.004 * i)
        U.setXY(2 * a + b, zU(x), zV(y))
      }))
      P.needsUpdate = U.needsUpdate = true
      if (!m.material.map) m.material.needsUpdate = true
      m.material.map = t
      m.material.opacity = moc
      m.visible = true
    })
  }
}

/** punkt okna w świecie: u, v w pikselach pliku (bez marginesu) */
export const naOknie = (o: { x: number; y: number; w: number }, u: number, v: number, W = OKNO_W): V3 => naMonitorze(o.x + (u * o.w) / W, o.y + (v * o.w) / W)
/** cztery rogi prostokąta w oknie, do ramki Obwod */
export const rogi = (o: { x: number; y: number; w: number }, [a, b, c, d]: [number, number, number, number], W = OKNO_W): V3[] => [naOknie(o, a, b, W), naOknie(o, c, b, W), naOknie(o, c, d, W), naOknie(o, a, d, W)]
/** środek prostokąta w oknie, do kursora */
export const srodek = (o: { x: number; y: number; w: number }, [a, b, c, d]: [number, number, number, number], W = OKNO_W): V3 => naOknie(o, (a + c) / 2, (b + d) / 2, W)

// ── miejsca okien na ekranie (całe okno widoczne) i ich części w pikselach pliku
export const ZSU = {
  x: 331, y: 22, w: 1178,
  lista: [243, 314, 1758, 920],
  wpis: [262, 326, 935, 496],
  nowa: [1810, 316, 2355, 389],
  narz: [1349, 1381, 2206, 1455],
} as const
export const OPCJE = { x: 300, y: 18, w: 1240, nazwa: [774, 740, 2207, 836], usb: [246, 1252, 1498, 1313], dalej: [2016, 1705, 2367, 1807] } as const
export const STEROWNIK = { x: 480, y: 38, w: 880, dane: [378, 715, 1520, 1210] } as const
export const TOOLS = { x: 450, y: 30, w: 940, wiersz: [98, 553, 2307, 620], wyslij: [1125, 2154, 1494, 2266] } as const
/** strona ze sterownikami: przew = przewinięcie 0..1; pobierz = przycisk przy Zebra Setup Utilities */
export const STRONA = { w: 1840, dol: (2330 * 1840) / STRONA_W - 1080, pobierz: [2087, 1975, 2437, 2075], karta: [100, 1872, 2500, 2177] } as const
/** ZDesigner: ustawienia druku (prędkość, zaczernienie, rodzaj druku) */
export const DRUK = { x: 200, y: 22, w: 1440, predk: [882, 274, 1357, 332], zacz: [882, 350, 1357, 408], tryb: [882, 423, 1357, 481] } as const
/** ZDesigner: rozmiar etykiety i podgląd */
export const ROZMIAR = { x: 210, y: 22, w: 1420, szer: [881, 453, 1116, 515], wys: [881, 534, 1116, 596], podglad: [1585, 215, 2259, 961] } as const
/** Windows: urządzenia i drukarki */
export const DRUKARKI = { x: 40, y: 50, w: 1760 } as const
/** Zebra Setup Utilities: kreator sieci, strona z adresem IP */
export const KREATOR = { x: 275, y: 22, w: 1290, dhcp: [555, 470, 775, 545], staly: [555, 572, 775, 646], pola: [783, 945, 2057, 1257], dalej: [1621, 1758, 1943, 1857] } as const
/** Windows: port TCP/IP drukarki */
export const PORT = { x: 220, y: 150, w: 1400, adres: [931, 630, 2191, 733], ok: [1588, 1005, 1925, 1131] } as const
/** Zebra Setup Utilities, Tools: wysyłanie pliku z oprogramowaniem do drukarki */
export const PLIK = { x: 450, y: 30, w: 940, wiersz: [63, 962, 2337, 1032], sciezka: [56, 1956, 2158, 2059], wyslij: [1124, 2204, 1504, 2320] } as const

type Uklad = { x: number; y: number; w: number }
type Prost = readonly [number, number, number, number]
/** wysokość celu kamery, przy której podpis u góry kadru stoi nad monitorem i nie zasłania okien */
export const nadMonitorem = (d: number) => 38.9 - 0.1667 * d
/** okno otwiera się od chwili a: rośnie z punktu piv */
export const otworz = (t: number, a: number, piv?: [number, number]): Partial<Warstwa> => ({ skala: lerp(0.35, 1, k(t, a, a + 0.24, OUT)), moc: k(t, a, a + 0.12), ...(piv ? { piv } : {}) })
export const warstwa = (img: string, o: Uklad, q: Partial<Warstwa> = {}): Warstwa => ({ img, x: o.x, y: o.y, w: o.w, ...q })
/** środek prostokąta w oknie, w jednostkach ekranu (punkt, z którego otwiera się następne okno) */
export const jednostki = (o: Uklad, [a, b, c, d]: Prost): [number, number] => [o.x + (((a + c) / 2) * o.w) / OKNO_W, o.y + (((b + d) / 2) * o.w) / OKNO_W]
/** monitor w miejscu poz, obrócony o obrY (stopa w zerze, skala sk): punkty okien w świecie i kamera przed ekranem */
export const monitorOkien = (poz: V3, obrY = 0, sk = 1) => {
  const p = (u: number, v: number): V3 => naMonitorze(u, v, [0, 0, 0], obrY).map((q, i) => poz[i] + sk * q) as V3
  const na = (o: Uklad, u: number, v: number) => p(o.x + (u * o.w) / OKNO_W, o.y + (v * o.w) / OKNO_W)
  return {
    p,
    rogi: (o: Uklad, [a, b, c, d]: Prost): V3[] => [na(o, a, b), na(o, c, b), na(o, c, d), na(o, a, d)],
    srodek: (o: Uklad, [a, b, c, d]: Prost): V3 => na(o, (a + c) / 2, (b + d) / 2),
    /** kamera na wprost: u = punkt ekranu (0..1840) pośrodku kadru, d = odległość */
    kam: (t: number, u: number, d: number, o: Partial<Kl> = {}): Kl => {
      const c = p(u, 540)
      return { t, az: 0, el: 2, d, cel: [c[0], nadMonitorem(d), c[2]], fov: 26, ...o }
    },
  }
}
