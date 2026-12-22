import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type Ustawienia, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, k, lerp } from '../hc100/wspolne'
import { wysun } from '../zt231/Docisk'
import { IOQ, czerwono, jasno, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { EK_H, EK_W, LISTA_JAKOSC, Y_LISTA, type StanEkranu } from './ekrany'
import { ET_X, GL_OS, SKOK, SZER_W, WAL, WN, type Drukarka, type Wstega } from './model'
import { M, NAW_KAT, ZIEL, ZOLTE, cien, haslo, oknoSlowa, otwarta, panel, przesunTasme, samaGlowica, scenaKoncowa, tylkoPustka, utworzFilm, wBok, zalane, type Budowa, type Koniec, type St } from './Zestaw'

// Blady wydruk na ZT610 i ZT620: kodów prawie nie widać.
// Motyw: wydruk nabiera czerni razem z kolejnymi krokami. Gęstość druku rośnie skokami: 0,19 (start) → 0,42 (po czyszczeniu) → 0,72 (Darkness)
// → 0,9 (Print Speed) → pełna czerń. Pas etykiet stoi obok ekranu dotykowego: każde kliknięcie to ciemniejsza etykieta.
// Sceny zmienia kod kreskowy: kreski rosną, aż zasłonią kadr.
// Mechanizm siedzi w grupie d.srodek: patyczek, film na wałku i wstęgi są w jej układzie, do kamer i podpisów idą przez M().

/** gęstość druku po kolejnych krokach */
const G0 = 0.19
const G1 = 0.42
const G2 = 0.72
const G3 = 0.9
/** zaczernienie w ustawieniach (przykładowe): przed zmianą i po czterech krokach */
const D0 = 15
const D1 = 19
/** linia druku na najniższej krawędzi brązowego paska przy otwartej głowicy [y, z] (układ mechanizmu) */
const [RY, RZ] = (() => {
  const [y, z, a] = [28.628 - GL_OS[1], 19.0 - GL_OS[0], -NAW_KAT]
  return [GL_OS[1] + y * Math.cos(a) - z * Math.sin(a), GL_OS[0] + y * Math.sin(a) + z * Math.cos(a)]
})()

// ───────────────────────── własne dodatki do modelu ─────────────────────────

/** kreski kodu: szersza etykieta ZT620 ma dłuższy kod, a nie rozciągnięty */
const kreski = (ile: number) => {
  const w: number[] = []
  let x = 7
  for (let i = 0; i < ile; i++) w.push(1 + ((x = (x * 31 + 17) % 101) % 4))
  return w
}
const KODY: Record<number, number[]> = {}
const losuj = (l: number) => () => (l = (l * 16807) % 2147483647) / 2147483647
/** etykieta z kodem na podkładzie: g = gęstość druku (szara farba i ubytki) */
const rysujEt = (c: CanvasRenderingContext2D, y0: number, SK: number, W: number, g: number, los: () => number) => {
  const H = SKOK * SK
  const m = 0.2 * SK
  const K = (KODY[W / SK] ??= kreski(W / SK > 12 ? 95 : 57))
  c.fillStyle = '#FBFBF8'
  c.beginPath()
  c.roundRect(m, y0 + 0.15 * SK, W - 2 * m, H - 0.3 * SK, 0.16 * SK)
  c.fill()
  const q = plotno(W, H)
  const t = q.getContext('2d')!
  t.fillStyle = '#0C0D0F'
  const x0 = 0.6 * SK
  const j = (W - 2 * x0) / K.reduce((a, b) => a + b, 0)
  let x = x0
  K.forEach((n, i) => {
    if (i % 2 === 0) t.fillRect(x, 0.55 * SK, n * j, 3.1 * SK)
    x += n * j
  })
  t.textBaseline = 'alphabetic'
  t.textAlign = 'center'
  t.font = `700 ${0.66 * SK}px InterHC, Inter, Arial, sans-serif`
  t.fillText('5 901234 123457', W / 2, 4.5 * SK)
  // za słabo dogrzane punkty: drobne ubytki w czerni
  t.globalCompositeOperation = 'destination-out'
  const ile = Math.round(9000 * (W / SK / 10.2) * (1 - g) ** 1.2)
  const pk = SK / 100
  for (let i = 0; i < ile; i++) {
    t.globalAlpha = 0.35 + 0.5 * los()
    t.fillRect(los() * W, los() * H, (2 + 3 * los()) * pk, (2 + 3 * los()) * pk)
  }
  c.globalAlpha = g
  c.drawImage(q, 0, y0)
  c.globalAlpha = 1
}
/** pas etykiet o szerokości SZ: rząd i ma gęstość G[i] (rząd 0 = pierwsze 5,4 cm taśmy) */
const PASY = new Map<string, THREE.Texture>()
const pas = (G: number[], SZ: number) => {
  const kl = `${SZ}|${G.join(',')}`
  let x = PASY.get(kl)
  if (!x) {
    const N = G.length
    const SK = N === 1 ? 160 : 100
    const kn = plotno(SZ * SK, N * SKOK * SK)
    const c = kn.getContext('2d')!
    c.fillStyle = '#E7D9B4'
    c.fillRect(0, 0, SZ * SK, N * SKOK * SK)
    const los = losuj(23)
    for (let i = 0; i < N; i++) rysujEt(c, (N - 1 - i) * SKOK * SK, SK, SZ * SK, G[i], los)
    x = tekstura(kn, true)
    x.repeat.set(1, 1 / N)
    PASY.set(kl, x)
  }
  return x
}
/** własny nadruk na wstędze (mapa materiału wierzchu; Wstega.ustaw przywraca swoją przy następnej klatce) */
const nadruk = (t: Wstega, tx: THREE.Texture) => {
  ;(t as unknown as { matG: THREE.MeshStandardMaterial }).matG.map = tx
}
const rzedy = (ile: number, g: (i: number) => number) => Array.from({ length: ile }, (_, i) => g(i))

/** obie ścianki brązowego paska w układzie głowicy (jak osad w modelu) */
const paskiGlowicy = (W: number) => {
  const [X0, X1] = [-2.48, 10.08 + W]
  const P: [number, number][] = [[19.78, 28.715], [19.0, 28.625], [18.12, 28.675]]
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap(([z, y]) => [X0, y - GL_OS[1], z - GL_OS[0], X1, y - GL_OS[1], z - GL_OS[0]]), 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 0.5, 1, 0.5, 0, 1, 1, 1], 2))
  g.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5])
  g.computeVertexNormals()
  return g
}
const rysujRysy = () => {
  const kn = plotno(2400, 340)
  const c = kn.getContext('2d')!
  const los = losuj(41)
  for (let i = 0; i < 260; i++) {
    const x = 2400 * (0.5 + (los() + los() + los() - 1.5) * 0.62)
    const h = 60 + 230 * los()
    const y = 170 - h / 2 + 40 * (los() - 0.5)
    const g = c.createLinearGradient(0, y, 0, y + h)
    const a = 0.12 + 0.5 * los()
    g.addColorStop(0, 'rgba(232,214,190,0)')
    g.addColorStop(0.5, `rgba(232,214,190,${a})`)
    g.addColorStop(1, 'rgba(232,214,190,0)')
    c.fillStyle = g
    c.fillRect(x, y, 2 + 9 * los() ** 2, h)
  }
  return tekstura(kn)
}

type Dodane = { film: THREE.Mesh; rysy: THREE.Mesh; drobne: THREE.Object3D[] }
const DODANE = new WeakMap<Drukarka, Dodane>()
/** prowadnik taśmy i oś obrotu na końcu głowicy: bez bocznej płyty wisiałyby w powietrzu, więc przy samej głowicy są schowane */
const luzne = (d: Drukarka) => {
  const w: THREE.Object3D[] = []
  for (const g of d.glowica.children)
    for (const o of g.children) {
      const q = o as THREE.Mesh
      if (!q.isMesh) continue
      q.geometry.computeBoundingBox()
      if (q.geometry.boundingBox!.max.z + q.position.z < 9.9) w.push(o)
    }
  return w
}
const dodane = (d: Drukarka): Dodane => {
  const j = DODANE.get(d)
  if (j) return j
  const drobne = luzne(d)
  // mokra warstwa alkoholu na wałku
  const film = new THREE.Mesh(
    new THREE.CylinderGeometry(WAL.r + 0.022, WAL.r + 0.022, 1, 64, 1, true).rotateZ(Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ color: '#7FA6BC', transparent: true, opacity: 0.42, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false })
  )
  film.renderOrder = 2
  d.srodek.add(film)
  // starty pasek: jasne rysy wzdłuż biegu etykiet na brązowym pasku głowicy
  const rysy = new THREE.Mesh(paskiGlowicy(d.W), new THREE.MeshStandardMaterial({ map: rysujRysy(), transparent: true, roughness: 0.6, side: THREE.DoubleSide, depthWrite: false }))
  rysy.renderOrder = 2
  d.glowica.add(rysy)
  const n: Dodane = { film, rysy, drobne }
  const zeruj = () => {
    film.visible = rysy.visible = false
    film.scale.set(1, 1, 1)
    for (const o of drobne) o.visible = true
  }
  zeruj()
  d.poZeruj.push(zeruj)
  DODANE.set(d, n)
  return n
}
/** sama podniesiona głowica, bez wiszących drobiazgów */
const gola = (d: Drukarka) => {
  samaGlowica(d, -NAW_KAT)
  for (const o of dodane(d).drobne) o.visible = false
}

/** patyczek: czubek w punkcie p, trzonek w stronę v (układ mechanizmu) */
const Z_OS = new THREE.Vector3(0, 0, 1)
const DL_TRZ = 2.2
const patyk = (d: Drukarka, p: V3, v: V3) => {
  d.patyczek.visible = true
  d.patyczek.position.set(...p)
  d.patyczek.quaternion.setFromUnitVectors(Z_OS, new THREE.Vector3(...v).normalize())
  // trzonek (13 cm) dłuższy, żeby jego drugi koniec zawsze zostawał poza kadrem
  const trzon = d.patyczek.children[1]
  const z0: number = (trzon.userData.z0 ??= trzon.position.z)
  trzon.scale.y = DL_TRZ
  trzon.position.z = z0 + 6.5 * (DL_TRZ - 1)
}

// ───────────────────────── przejście z motywu: kod kreskowy ─────────────────────────

/** nowa scena wchodzi kreskami kodu: kreski grubieją od lewej do prawej, aż zasłonią cały kadr */
const PASKI = (() => {
  const w = [3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 1, 3, 2, 4, 1, 2, 3]
  const j = 1920 / w.reduce((a, b) => a + b, 0)
  let x = 0
  return w.map((n) => {
    const p: [number, number] = [x, n * j]
    x += n * j
    return p
  })
})()
const zKodu = (t0: number, dl = 0.44) => (t: number) => {
  const u = (t - t0) / dl
  if (u >= 1) return null
  if (u <= 0) return 'M0 0Z'
  const P = PASKI.map(([x, w], i) => {
    const g = w * k(u, 0.42 * (i / PASKI.length), 0.42 * (i / PASKI.length) + 0.56, IO)
    return g > 0.5 ? `M${x.toFixed(1)} 0H${(x + g + 0.6).toFixed(1)}V1080H${x.toFixed(1)}Z` : ''
  }).join('')
  return P || 'M0 0Z'
}

// ───────────────────────── stół: ekran dotykowy z lewej, pas etykiet z prawej ─────────────────────────

const SY = 60
/** linia druku tuż nad górnym brzegiem kadru */
const GORA = SY + 11.2
/** ekran wyjęty z drukarki: środek, skala, wysokość (cm, przed skalą) */
const LCD_X = -9
const LCD_Y = SY - 1.1
const SK_LCD = 0.77
const LCD_OBR = 0.12
const LCD_H = (12 * EK_H) / EK_W
/** punkt ekranu (piksele 480 × 847) w świecie */
const naLCD = (px: number, py: number): V3 => {
  const lx = 12 * SK_LCD * (px / EK_W - 0.5)
  return [LCD_X + lx * Math.cos(LCD_OBR), LCD_Y + LCD_H * SK_LCD * (0.5 - py / EK_H), -lx * Math.sin(LCD_OBR)]
}
/** ekran nadlatuje z głębi (wstecz: od strony kamery), po wyborze przelatuje obok kamery (wstecz: cofa się w głąb) */
const ekran = (d: Drukarka, i: number, e: StanEkranu, t: number, od: number, doo = 1e9, o: { wstecz?: boolean; cofa?: boolean } = {}) => {
  if (t < od || t > doo + 0.24) return
  const we = k(t, od, od + 0.32, OUT)
  const wy = k(t, doo - 0.08, doo + 0.22, IN)
  const z = lerp(o.wstecz ? 24 : -40, 0, we) + (o.cofa ? -40 : 30) * wy
  d.plansza(i, e, [LCD_X - (o.wstecz ? 8 * (1 - we) : 0) - (o.cofa ? 0 : 3 * wy), LCD_Y, z], [0, LCD_OBR, 0], SK_LCD, k(we, 0, 0.35) * (1 - k(wy, 0.1, 0.55)))
}
const swiatloStolu = (kol = TLO): Ustawienia => jasno({ tlo: kol, podloga: false, klucz: [-14, 76, 48], cienCel: [0, SY, 0], cienR: 26, cien: 0.3, kluczSila: 1.7 })
const kStolu = (a: number, b: number): Kl[] => [
  { t: a, az: -7, el: 2, d: 41, cel: [0, SY, 0], fov: 28 },
  { t: b, az: 6, el: 1, d: 39.5, cel: [0, SY, 0], fov: 28 },
]
/** plansza ekranu na stałym miejscu przed kamerą: x, y w cm od środka kadru, D = odległość */
const przedKamera = (d: Drukarka, i: number, e: StanEkranu, c: Kadr, x: number, y: number, D: number, sk: number, kryc: number) => {
  const p = new THREE.Vector3(...c.poz)
  const f = new THREE.Vector3(...c.cel).sub(p).normalize()
  const r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize()
  const u = new THREE.Vector3().crossVectors(r, f)
  p.addScaledVector(f, D).addScaledVector(r, x).addScaledVector(u, y)
  const q = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, u, f.clone().negate()))
  d.plansza(i, e, [p.x, p.y, p.z], [q.x, q.y, q.z], sk, kryc)
}
/** ramka SVG rysowana w kadrze wokół prostokąta z ekranu */
const ramkaLCD = (c: Kadr, x0: number, y0: number, x1: number, y1: number) => {
  const [a, b] = naEkran(c, naLCD(x0, y0))
  const [e, f] = naEkran(c, naLCD(x1, y1))
  return { x: a, y: b, width: Math.max(1, e - a), height: Math.max(1, f - b) }
}

const blado = (B: Budowa): Koniec => {
  const { T, H } = B
  const { W } = H
  const S = (n: number) => B.S(n)
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  const zielony: St[] = ['g', null, null, null, null]
  const SZ = SZER_W[H.w]
  // ZT620 jest szersza: F = kadry całej drukarki, G = kadry całej głowicy i wałka, U = kadry etykiety; P = środek komory w poprzek
  const [F, G, U] = H.z620 ? [1.13, 1.42, 1.3] : [1, 1, 1]
  const P = W / 2
  const XS = 3.6 + P
  /** pas etykiet na stole: lewy brzeg */
  const PAS_X = H.z620 ? -2 : 1.5
  /** napisy i ścieżka menu stoją nad ekranem, nie na pasie etykiet */
  const SC_X = 540
  const sciezka = (czl: [string, number][], doo: number) => B.L.push({ od: czl[0][1], doo, x: SC_X, y: 26, rozm: 46, czl: true, grupy: czl.map(([tx, od], i) => ({ tx: i ? `  ›  ${tx}` : tx, od })) })
  /** pas etykiet wisi pionowo i zjeżdża w dół; g = gęstość kolejnych etykiet */
  const pasEtykiet = (d: Drukarka, p: number, g: number[]) => {
    const t = d.tasmy[0]
    t.ustaw(0, 23, (s) => [-WN.z, GORA - WN.y - s], PAS_X, p, 'kod', SZ)
    nadruk(t, pas(g, SZ))
  }
  const wyjscie = (d: Drukarka, p: number, g: number[], w = 15, o: { bok?: number; ugiecie?: number } = {}) => {
    d.etykiety({ posuw: p, wystaje: w, druk: 'kod', ugiecie: 0.85, ...o })
    nadruk(d.wydruk, pas(g, SZ))
  }
  const krok = (t: number, K: number[]) => K.filter((a) => t >= a).length
  const nac = (t: number, K: number[]) => K.some((a) => t >= a - 0.02 && t < a + 0.12)
  /** droga przy prędkości z odcinków [chwila, cm/s] */
  const calka = (V: [number, number][], t: number) => {
    let s = 0
    for (let i = 0; i < V.length - 1; i++) {
      const [a, va] = V[i]
      const [b, vb] = V[i + 1]
      if (t <= a) break
      const x = Math.min(t, b)
      const vx = lerp(va, vb, (x - a) / (b - a))
      s += ((va + vx) / 2) * (x - a)
    }
    return s
  }
  const odSpodu = (c: Kadr): Partial<Ustawienia> => ({ ...cien(c), podloga: false, klucz: [10 + P, 10, 46], cienR: 12 + P, cienCel: M(XS, RY, RZ), niebo: 1.5, otoczenie: 0.6 })

  // ═════ 1. Etykieta wychodzi z drukarki, a kod ledwo widać; żółte zalanie, BLADY WYDRUK ═════
  const ZOL = T(1, 'blado') + 0.02
  const P1 = (t: number) => SKOK * 3 + 0.2 + 6.2 * t
  const ET1: V3 = [4 + P, 25.6, 26.4]
  const k1: Kl[] = [
    { t: 0, az: -30, el: 20, d: 15 * U, cel: [3.6 + P, 27, 24], fov: 28 },
    { t: 1.1, az: -20, el: 15, d: 20 * U, cel: [3.6 + P, 26.4, 24.4], fov: 28 },
    { t: ZOL + 0.4, az: -4, el: 10, d: 27 * U, cel: [3.4 + P, 26.4, 24], fov: 28 },
  ]
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      const c = lot(t, k1)
      panel(d, zielony)
      d.barwiaca({ posuw: P1(t) })
      wyjscie(d, P1(t), [G0])
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  const k1b: Kl[] = [
    { t: ZOL, az: 4, el: 6, d: 113 * F, cel: [P, 24.7, 0], fov: 28 },
    { t: s2 + 0.3, az: -2, el: 6, d: 118 * F, cel: [P, 24.7, 0], fov: 28 },
  ]
  const s1 = haslo({ tx: 'BLADY WYDRUK', ref: lot(ZOL + 1.1, k1b, { dryf: 0 }), szer: 0.82 })
  const W1 = ZOL + 0.28
  B.ujecie({
    od: ZOL,
    krag: { p: ET1, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k1b)
      panel(d, zielony)
      d.barwiaca({ posuw: P1(t) })
      wyjscie(d, P1(t), [G0])
      s1(d, c, oknoSlowa(t, W1, s2 - 0.08), TUSZ, { dy: -0.9 * (1 - k(t, W1, W1 + 0.26, OUT)) })
      return { kadr: c, ust: zalane(ZOLTE, cien(c)) }
    },
  })
  B.podpis('kod ledwo widać', [7 + W, 23.4, 27.4], T(1, 'kody') + 0.1, s2 - 0.12, 420, 60)
  B.dz('druk', 0, 0.45, { dl: s2 - 0.2 })
  B.dz('lampka', ZOL, 0.7)
  B.dz('uderzenie', W1, 1)

  // ═════ 2–3a. Jedno ujęcie: przez wylot do głowicy, pokrywa, dźwignia, taśma i etykiety na bok, metalowa rama ═════
  const glo = T(2, 'głowicy')
  const pdn = T(2, 'podnieś')
  const obr = T(2, 'obróć')
  const gorD = T(2, 'góry')
  const wyj = T(2, 'wyjmij')
  const tas = T(2, 'taśmę')
  const ety = T(2, 'etykiety')
  const dot = T(3, 'dotknij')
  const met = T(3, 'metalowej')
  const pot = T(3, 'potem')
  /** chromowana oś w bocznej płycie mechanizmu: tam dłoń dotyka metalu */
  const RAMA: V3 = M(11.62 + W, 27.7, 19.0)
  const k2: Kl[] = [
    { t: s2 - 0.1, az: 12, el: 3, d: 56 * F, cel: [3 + P, 27.4, 16], fov: 28 },
    { t: glo, az: 2, el: -5, d: 25 * G, cel: [XS, 29.4, 20], fov: 28 },
    { t: pdn - 0.1, az: -3, el: -4, d: 24 * G, cel: [XS, 29.6, 20], fov: 28 },
    { t: pdn + 0.75, az: 4, el: 11, d: 94 * F, cel: [1.4 + P, 25.4, 3.4], fov: 28 },
    { t: obr + 0.35, az: 36, el: 10, d: 58 * F, cel: [5.8 + P * 1.4, 30, 10], fov: 28 },
    { t: gorD + 0.15, az: 45, el: 11, d: 52 * F, cel: [6.4 + P * 1.4, 30.4, 10.4], fov: 28 },
    { t: tas + 0.1, az: 48, el: 14, d: 60 * F, cel: [6 + P * 1.4, 28.8, 7.4], fov: 28 },
    { t: ety + 0.35, az: 50, el: 12, d: 54 * F, cel: [6.6 + P * 1.6, 28.6, 9], fov: 28 },
    { t: met, az: 56, el: 7, d: 32, cel: [8.4 + W, 28.4, 15.2], fov: 28 },
    { t: pot + 0.3, az: 61, el: 5, d: 27, cel: [8.8 + W, 28.3, 15.6], fov: 28 },
  ]
  B.ujecie({
    od: s2 - 0.08,
    sc: zKodu(s2 - 0.08),
    poza: (d, t) => {
      const c = lot(t, k2)
      d.otworz(k(t, pdn, pdn + 0.7, IOQ))
      const o = k(t, obr + 0.06, gorD + 0.12, IO)
      otwarta(d, o)
      panel(d, zielony)
      const wt = k(t, wyj + 0.12, tas + 0.42, IN)
      if (wt < 1) {
        d.barwiaca({ kat: NAW_KAT * o })
        przesunTasme(d, (60 + W) * wt)
      }
      const cof = k(t, tas + 0.12, ety + 0.02, IO)
      const we = k(t, ety, ety + 0.6, IN)
      if (we < 1) {
        const w = lerp(6, -14, cof)
        wyjscie(d, SKOK * 9 + 0.2 + w - 6, [G0], w, { bok: (70 + W) * we })
        d.prowadnica.position.x = ET_X + d.SZ
      } else {
        d.tasma.g.visible = d.wydruk.g.visible = false
        d.rolka.visible = false
      }
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.podpis('głowica', M(9.4 + W, 30.2, 20), glo - 0.06, pdn - 0.12, 130, -260)
  B.napis('dźwignia do góry', obr + 0.02, wyj - 0.06)
  B.napis('taśma i etykiety na bok', wyj + 0.04, s3 - 0.02)
  B.napis('dotknij metalowej ramy', dot, pot - 0.1)
  B.dz('szum', s2, 0.45)
  B.dz('dotyk', glo, 0.7)
  B.dz('pokrywa', pdn + 0.35, 0.8)
  B.dz('dzwignia', gorD - 0.1, 0.9)
  B.dz('wysun', tas + 0.1, 0.6)
  B.dz('nasun', ety + 0.3, 0.7)
  B.dz('dotyk', met + 0.1, 0.9)
  B.N.push({
    od: met - 0.1,
    doo: pot + 0.4,
    el: (t, c) => {
      const [x, y] = naEkran(c, RAMA)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          {[0, 1, 2].map((i) => {
            const a = met + 0.1 + i * 0.22
            return t > a && <circle key={i} cx={x} cy={y} r={16 + 190 * k(t, a, a + 0.7, OUT)} fill="none" stroke={ZOLTE} strokeWidth={10} opacity={1 - k(t, a + 0.25, a + 0.7)} />
          })}
        </svg>
      )
    },
  })

  // ═════ 3b. Sama głowica od spodu: patyczek jedzie po brązowym pasku od końca do końca, za nim zostaje czysty ślad ═════
  const pat = T(3, 'patyczkiem')
  const alk = T(3, 'alkoholem')
  const przt = T(3, 'przetrzyj')
  const bra = T(3, 'brązowy')
  const OD3 = pot + 0.06
  const CA = przt - 0.34
  const CB = s4 - 0.34
  const env = (t: number) => k(t, CA, CA + 0.15) * (1 - k(t, CB - 0.12, CB))
  /** szorowanie: krótkie ruchy tam i z powrotem, przesuwają się od lewego do prawego końca */
  const xS = (t: number) => lerp(-2.6, 10 + W, k(t, CA, CB, Easing.bezier(0.3, 0.1, 0.7, 0.9))) + 0.6 * Math.sin((t - CA) * 2 * Math.PI * 3.2) * env(t)
  const zasieg = (t: number) => {
    if (t < CA) return -9
    if (t >= CB - 0.05) return 99
    let m = -9
    for (let i = 0; i <= 80; i++) m = Math.max(m, xS(lerp(CA, t, i / 80)))
    return m
  }
  const k3: Kl[] = [
    { t: OD3, az: 38, el: -12, d: 40 * G, cel: [XS, 30.6, 17], fov: 28 },
    { t: alk, az: 20, el: -25, d: 26 * G, cel: [XS, 30.2, 18.2], fov: 28 },
    { t: CA, az: 8, el: -33, d: 20 * G, cel: [XS, 30, 18.2], fov: 28 },
    { t: s4 + 0.3, az: -13, el: -32, d: 19.5 * G, cel: [XS, 30, 18.2], fov: 28 },
  ]
  B.ujecie({
    od: OD3,
    krag: { p: RAMA, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k3)
      gola(d)
      d.brud(zasieg(t))
      const wej = 1 - k(t, pat - 0.2, pat + 0.95, Easing.out(Easing.poly(2.6)))
      const wyc = k(t, CB, CB + 0.34, IN)
      if (t > pat - 0.2 && wyc < 1) patyk(d, [xS(t) + 9 * wyc, RY - 0.38 - 16 * wej - 3 * wyc, RZ + 0.1 + 9 * wej + 5 * wyc], [lerp(0.5, 0.05, k(xS(t), 0, 9 + W, (v) => v)), -0.75, 0.55])
      return { kadr: c, ust: jasno(odSpodu(c)) }
    },
  })
  B.napis('alkohol izopropylowy 99,7%', alk - 0.06, przt + 0.1)
  B.podpis('brązowy pasek', M(0.6, RY, RZ), bra - 0.06, s4 - 0.14, 250, -330)
  B.dz('szum', OD3, 0.4)
  B.dz('wysun', pat + 0.1, 0.4)
  for (let i = 0; i < 6; i++) B.dz('wysun', CA + 0.12 + i * 0.3125, 0.35, { tempo: 1.25 })

  // ═════ 4. Wałek: obraca się pod patyczkiem, potem alkohol odparowuje ═════
  const obc = T(4, 'obracając')
  const poc = T(4, 'poczekaj')
  const WA = T(4, 'też') - 0.14
  const WB = poc - 0.02
  const SCH: [number, number] = [T(4, 'aż') - 0.1, s5 - 0.18]
  const [WX0, WX1] = [-2.0, 9.0 + W]
  const xW = (t: number) => lerp(-1.8, 8.8 + W, k(t, WA, WB, Easing.bezier(0.4, 0.1, 0.6, 0.9)))
  const k4: Kl[] = [
    { t: s4 - 0.1, az: -26, el: 28, d: 28 * G, cel: [3.2 + P, 28.4, 18.6], fov: 28 },
    { t: obc, az: -21, el: 37, d: 20 * G, cel: [2.8 + P, 28, 18.8], fov: 28 },
    { t: WB, az: -14, el: 39, d: 20 * G, cel: [XS, 28, 18.8], fov: 28 },
    { t: s5 + 0.3, az: -3, el: 36, d: 18.5 * G, cel: [XS, 28, 18.8], fov: 28 },
  ]
  const kat4 = (t: number) => 3.4 * Math.max(0, Math.min(t, WB) - WA)
  B.ujecie({
    od: s4 - 0.08,
    krag: { p: M(XS, RY, RZ), dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k4)
      d.otworz(1)
      otwarta(d, 1)
      panel(d, zielony)
      d.tasma.g.visible = d.wydruk.g.visible = false
      d.rolka.visible = false
      const x = xW(t)
      d.brudnyWalek(t < WA ? -9 : x)
      d.walek.rotation.x += kat4(t)
      const [, wy, wz] = d.WALEK
      const od = 1.12 + 0.05 * Math.sin(t * 31) * k(t, WA, WA + 0.2) * (1 - k(t, WB - 0.15, WB)) + 16 * (1 - k(t, WA - 0.62, WA, OUT)) + 17 * k(t, WB, WB + 0.5, IN)
      if (t > WA - 0.62 && t < WB + 0.5) patyk(d, [x, wy + od * Math.sin(0.9), wz + od * Math.cos(0.9)], [lerp(0.55, -0.3, k(x, 2 + W, 8.4 + W, (v) => v)), 0.6, 0.72])
      const { film } = dodane(d)
      const [a, b] = [lerp(WX0, WX1, k(t, SCH[0], SCH[1], (v) => v)), Math.min(WX1, x)]
      film.visible = t > WA && b - a > 0.05
      film.scale.x = Math.max(0.01, b - a)
      film.position.set((a + b) / 2, wy, wz)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  // strzałka obrotu wokół wałka: rośnie i jedzie razem z nim
  B.N.push({
    od: obc - 0.1,
    doo: poc + 0.1,
    el: (t, c) => {
      const x = -0.9
      const u = k(t, obc - 0.06, obc + 0.4, OUT)
      const wy = k(t, poc - 0.12, poc + 0.06, IN)
      const p = (a: number): [number, number] => naEkran(c, M(x + 1.1 * Math.cos(a), WAL.y + 1.6 * Math.cos(a), WAL.z + 1.6 * Math.sin(a)))
      const f = 0.12 * Math.sin((t - obc) * 5)
      const [A0, A1] = [-0.75 + f, lerp(-0.7, 1.45, u) + f]
      const n = 30
      const Q = Array.from({ length: n + 1 }, (_, i) => p(lerp(A0, A1, i / n)))
      const [ex, ey] = Q[n]
      const [px, py] = Q[n - 3]
      const g = (Math.atan2(ey - py, ex - px) * 180) / Math.PI
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, obc - 0.08, obc + 0.04) * (1 - wy) }}>
          <path d={`M${Q.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join('L')}`} fill="none" stroke={ZOLTE} strokeWidth={20} strokeLinecap="round" />
          <path d="M-8 -38L50 0L-8 38Z" fill={ZOLTE} transform={`translate(${ex.toFixed(1)} ${ey.toFixed(1)}) rotate(${g.toFixed(1)})`} />
        </svg>
      )
    },
  })
  B.napis('obracaj wałek ręką', obc - 0.04, poc - 0.1)
  B.napis('aż alkohol odparuje', T(4, 'aż') - 0.04, s5 - 0.1)
  B.dz('szum', s4, 0.4)
  B.dz('pokretlo', obc, 0.6)
  B.dz('pokretlo', obc + 0.6, 0.45)
  B.dz('syk', SCH[0] + 0.1, 0.45)

  // ═════ 5a. Po czyszczeniu: druk ciemniejszy, ale dalej blady ═════
  const LCD5 = T(5, 'wybierz') - 0.02
  const P5 = (t: number) => SKOK * 4 + 0.2 + wysun(t, s5 - 0.2, LCD5 + 0.2, SKOK * 2.6)
  const k5: Kl[] = [
    { t: s5 - 0.1, az: 18, el: 14, d: 35 * U, cel: [3.4 + P, 26, 23], fov: 28 },
    { t: LCD5 - 0.3, az: 6, el: 11, d: 32 * U, cel: [2.8 + P, 26.2, 23], fov: 28 },
    { t: LCD5 + 0.4, az: -4, el: 7, d: 36 * U, cel: [-1.6, 27, 23], fov: 28 },
  ]
  B.ujecie({
    od: s5 - 0.08,
    sc: zKodu(s5 - 0.08),
    poza: (d, t) => {
      const c = lot(t, k5)
      panel(d, zielony)
      d.barwiaca({ posuw: P5(t) })
      // starsza etykieta na końcu pasa jest jeszcze prawie biała, nowe wychodzą ciemniejsze
      wyjscie(d, P5(t), rzedy(8, (i) => (i < 4 ? G0 : G1)))
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.napis('lepiej, ale dalej blado', T(5, 'dalej') - 0.04, LCD5 - 0.06)
  B.dz('uderzenie', s5 + 0.02, 0.8)
  B.dz('druk', s5 - 0.1, 0.4, { dl: 1.2 })

  // ═════ 5b. Menu › Print › Print Quality › Darkness: każde kliknięcie to ciemniejsza etykieta; skala 0–30 ═════
  const dru5 = T(5, 'druk')
  const jak5 = T(5, 'jakość')
  const zac5 = T(5, 'zaczernienie')
  const pod5 = T(5, 'podnieś')
  const ska = T(5, 'skala')
  const zer = T(5, 'zera')
  const trz = T(5, 'trzydziestu')
  const [E1, E2, E3] = [dru5, jak5 + 0.24, zac5 + 0.26]
  const KLIK = [0, 1, 2, 3].map((i) => pod5 + 0.12 + i * 0.34)
  const P5b = (t: number) => SKOK * 6 + KLIK.reduce((s, a) => s + wysun(t, a, a + 0.26, SKOK), 0)
  const GK = [G1, 0.5, 0.58, 0.65, G2]
  const k5b: Kl[] = [
    { t: LCD5, az: -7, el: 2, d: 41, cel: [0, SY, 0], fov: 28 },
    { t: E3, az: 1, el: 1.5, d: 40, cel: [0, SY, 0], fov: 28 },
    { t: ska - 0.12, az: 5, el: 1, d: 39, cel: [-0.3, SY, 0], fov: 28 },
    { t: ska + 0.42, az: -2, el: 0, d: 28.5, cel: [LCD_X + 5.6, SY - 1.7, 0], fov: 28 },
    { t: s6 + 0.3, az: -6, el: 0, d: 27, cel: [LCD_X + 5.2, SY - 1.9, 0], fov: 28 },
  ]
  B.ujecie({
    od: LCD5,
    krag: { p: H.EKR, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k5b, { dryf: 0.5 })
      tylkoPustka(d)
      pasEtykiet(d, P5b(t), rzedy(11, (i) => (i < 3 ? G0 : GK[Math.max(0, Math.min(4, i - 5))])))
      if (t < E1 + 0.24) ekran(d, 0, { e: 'home', stan: 'idle', traf: t > LCD5 + 0.12 }, t, -9, E1)
      ekran(d, 1, { e: 'druk', traf: t > jak5 - 0.04 ? 0 : undefined }, t, E1, E2)
      ekran(d, 2, { e: 'lista', karta: 2, nag: 'Print', poz: LISTA_JAKOSC({ ciemnosc: `${D0}.0` }), traf: t > zac5 - 0.04 ? 1 : undefined }, t, E2, E3)
      ekran(d, 3, { e: 'liczba', karta: 2, nag: 'Print', nazwa: 'Darkness', v: D0 + krok(t, KLIK), min: 0, max: 30, d: 1, traf: nac(t, KLIK) ? 1 : undefined }, t, E3)
      return { kadr: c, ust: swiatloStolu() }
    },
  })
  sciezka([['Menu', LCD5 + 0.12], ['Print', dru5 + 0.02], ['Print Quality', jak5 - 0.04], ['Darkness', zac5 - 0.04]], ska - 0.12)
  B.napis('skala od 0 do 30', ska + 0.1, s6 - 0.14, { x: 1440, y: 60 })
  B.dz('klik', LCD5 + 0.12, 0.7)
  B.dz('klik', jak5 - 0.04, 0.7)
  B.dz('klik', zac5 - 0.04, 0.7)
  for (const a of [E1, E2, E3]) B.dz('wysun', a + 0.06, 0.4)
  KLIK.forEach((a, i) => {
    B.dz('klik', a, 0.8)
    B.dz('druk', a, 0.35, { dl: 0.24 })
    if (i === 3) B.dz('dotyk', a + 0.26, 0.6)
  })
  // skala zaczernienia: żółta ramka rośnie po suwaku od 0,0 do 30,0
  B.N.push({
    od: ska,
    doo: s6 + 0.3,
    el: (t, c) => {
      const u = lerp(k(t, ska + 0.1, zer + 0.1, IO) * 0.22, 1, k(t, zer + 0.1, trz + 0.24, IO))
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, ska + 0.08, ska + 0.18) * (1 - k(t, s6 - 0.2, s6 - 0.06)) }}>
          <rect {...ramkaLCD(c, 26, 546, 26 + 428 * u, 652)} rx={22} fill="none" stroke={ZOLTE} strokeWidth={13} />
        </svg>
      )
    },
  })
  B.dz('wysun', ska + 0.1, 0.4)
  B.dz('dotyk', zer, 0.5)
  B.dz('dotyk', trz + 0.2, 0.7)

  // ═════ 6a. Szybki pas zwalnia, a druk robi się ciemniejszy ═════
  const zwo = T(6, 'zwolnij')
  const pre = T(6, 'prędkość')
  const LCD6 = pre - 0.06
  const ZW = zwo + 0.3
  const v6: [number, number][] = [[s6 - 0.3, 30], [ZW - 0.1, 30], [ZW + 0.5, 8], [99, 8]]
  const P6 = (t: number) => 15.6 + calka(v6, t)
  const R6 = Math.ceil(P6(ZW + 0.2) / SKOK)
  const k6: Kl[] = [
    { t: s6 - 0.1, az: -24, el: 12, d: 38 * U, cel: [3 + P, 26, 22.5], fov: 28 },
    { t: LCD6 + 0.4, az: -8, el: 15, d: 28 * U, cel: [3.8 + P, 25.8, 23.6], fov: 28 },
  ]
  B.ujecie({
    od: s6 - 0.08,
    krag: { p: [PAS_X + SZ / 2, SY - 2, 0], dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k6)
      panel(d, zielony)
      const p = P6(t)
      d.barwiaca({ posuw: p })
      wyjscie(d, p, rzedy(R6 + 4, (i) => (i < R6 ? 0.55 : 0.85)))
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.napis('wolniejszy druk', T(6, 'też') - 0.02, LCD6 - 0.02)
  B.dz('druk', s6 - 0.05, 0.5, { dl: ZW - s6 + 0.3, tempo: 1.3 })
  B.dz('druk', ZW + 0.35, 0.35, { dl: 1, tempo: 0.8 })

  // ═════ 6b. Print Speed w tym samym menu: pas zwalnia przy każdym kliknięciu ═════
  const tym = T(6, 'tym')
  const E6 = LCD6 + 0.34
  const KLS = [E6 + 0.18, E6 + 0.36, E6 + 0.54]
  const E7 = Math.max(tym - 0.04, KLS[2] + 0.12)
  const vS: [number, number][] = [[LCD6 - 0.3, 24], [KLS[0], 24], [KLS[0] + 0.14, 18], [KLS[1], 18], [KLS[1] + 0.14, 12], [KLS[2], 12], [KLS[2] + 0.14, 6], [99, 6]]
  const PSS = (t: number) => 21.6 + calka(vS, t)
  const GS = [G2, 0.78, 0.84, G3]
  const RS = KLS.map((a) => Math.ceil(PSS(a) / SKOK))
  const k6b = kStolu(LCD6, s7 + 0.3)
  const lista = (predkosc: string, traf?: number): StanEkranu => ({ e: 'lista', karta: 2, nag: 'Print', poz: LISTA_JAKOSC({ ciemnosc: `${D1}.0`, predkosc }), traf })
  B.ujecie({
    od: LCD6,
    krag: { p: [4 + P, 26.4, 25.6], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6b, { dryf: 0.5 })
      tylkoPustka(d)
      pasEtykiet(d, PSS(t), rzedy(RS[2] + 4, (i) => GS[RS.filter((r) => i >= r).length]))
      if (t < E6 + 0.24) ekran(d, 4, lista('6.0', t > LCD6 + 0.14 ? 2 : undefined), t, -9, E6)
      ekran(d, 5, { e: 'liczba', karta: 2, nag: 'Print', nazwa: 'Print Speed', v: 6 - krok(t, KLS), min: 2, max: H.z620 ? 12 : 14, d: 1, traf: nac(t, KLS) ? -1 : undefined }, t, E6, E7, { cofa: true })
      ekran(d, 6, lista('3.0'), t, E7, 1e9, { wstecz: true })
      return { kadr: c, ust: swiatloStolu() }
    },
  })
  sciezka([['Print Quality', LCD6 + 0.2], ['Print Speed', LCD6 + 0.3]], E7 + 0.02)
  B.napis('to samo menu: Print Quality', E7 + 0.1, s7 - 0.1, { x: SC_X, y: 30, rozm: 46 })
  // oba ustawienia stoją w jednej liście, jedno pod drugim
  B.N.push({
    od: E7 + 0.2,
    doo: s7 + 0.3,
    el: (t, c) => (
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, E7 + 0.24, E7 + 0.34) * (1 - k(t, s7 - 0.16, s7 - 0.06)) }}>
        <rect {...ramkaLCD(c, 26, 158 + 78 - 8, 454, 158 + 78 - 8 + lerp(92, 170, k(t, E7 + 0.3, E7 + 0.6, IO)))} rx={20} fill="none" stroke={ZOLTE} strokeWidth={12} />
      </svg>
    ),
  })
  B.dz('klik', LCD6 + 0.14, 0.7)
  B.dz('wysun', E6 + 0.04, 0.4)
  for (const a of KLS) B.dz('klik', a, 0.8)
  B.dz('druk', LCD6, 0.35, { dl: s7 - LCD6 - 0.2 })
  B.dz('wysun', E7 + 0.04, 0.45)
  B.dz('dotyk', E7 + 0.5, 0.6)

  // ═════ 7. Najmocniejsze wejście muzyki: Print Type. Z taśmą barwiącą Thermal Transfer, bez taśmy Direct Thermal ═════
  const rod = T(7, 'rodzaj')
  const ta7 = T(7, 'taśmą')
  const tt7 = T(7, 'termotransferowy')
  const bez = T(7, 'bez')
  const dt7 = T(7, 'termiczny')
  const LI7 = rod + 0.3
  const DG: [number, number] = [bez - 0.5, bez - 0.12]
  const PRZ: [number, number] = [bez - 0.1, bez + 0.52]
  const DD: [number, number] = [dt7 - 0.02, dt7 + 0.34]
  const ZGR = s8 + 0.34
  const k7: Kl[] = [
    { t: s7 - 0.1, az: 14, el: 9, d: 78 * F, cel: [3 + P, 28, 10], fov: 28 },
    { t: LI7, az: 30, el: 10, d: 66 * F, cel: [5 + P * 1.3, 29.4, 10], fov: 28 },
    { t: tt7, az: 38, el: 11, d: 62 * F, cel: [5.4 + P * 1.3, 29.8, 10], fov: 28 },
    { t: bez + 0.2, az: 41, el: 12, d: 66 * F, cel: [5.6 + P * 1.3, 29.2, 9.4], fov: 28 },
    { t: ZGR + 0.4, az: 33, el: 11, d: 60 * F, cel: [5 + P * 1.3, 28.8, 11], fov: 28 },
  ]
  const P7 = (t: number) => SKOK * 6 + 0.2 + wysun(t, s7 - 0.2, LI7 + 0.5, SKOK * 2) + 3.4 * Math.max(0, Math.min(t, DG[0]) - LI7 - 0.3) + wysun(t, DD[1] + 0.04, ZGR + 0.3, SKOK * 1.6)
  /** ekran drukarki: lista Print Quality, potem Print Type z wybraną opcją */
  const typ7 = (t: number): StanEkranu =>
    t < LI7
      ? { e: 'lista', karta: 2, nag: 'Print', poz: LISTA_JAKOSC({ ciemnosc: `${D1}.0`, predkosc: '3.0' }), traf: t > rod - 0.02 ? 3 : undefined }
      : { e: 'wybor', karta: 2, nag: 'Print', nazwa: 'Print Type', op: ['Thermal Transfer', 'Direct Thermal'], wyb: t < dt7 + 0.1 ? 0 : 1, traf: t > tt7 - 0.04 && t < tt7 + 0.3 ? 0 : t > dt7 - 0.06 && t < dt7 + 0.3 ? 1 : undefined }
  const kadr7 = (t: number) => wBok(lot(t, k7), H.z620 ? 0.23 : 0.22)
  /** plansza ekranu stoi z lewej przed kamerą */
  const [EX, EY, ED, ES] = [-10.2, 0, 34, 0.64]
  B.ujecie({
    od: s7 - 0.08,
    sc: zKodu(s7 - 0.08, 0.36),
    poza: (d, t) => {
      const c = kadr7(t)
      d.otworz(1)
      panel(d, zielony)
      const o = k(t, ...DG, IO) * (1 - k(t, ...DD, IO))
      otwarta(d, o)
      const p = P7(t)
      const wt = k(t, ...PRZ, IN)
      if (wt < 1) {
        d.barwiaca({ posuw: p, kat: NAW_KAT * o })
        przesunTasme(d, (64 + W) * wt)
      }
      wyjscie(d, p, [1], 9)
      d.pokaz(typ7(t))
      const we = k(t, s7 + 0.02, s7 + 0.4, OUT)
      przedKamera(d, 0, typ7(t), c, EX - 14 * (1 - we), EY, ED, ES, 1)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.podpis('taśma barwiąca', M(5 + W, 33.6, 19.6), ta7 - 0.04, tt7 - 0.1, 250, -250)
  B.napis('z taśmą: Thermal Transfer', tt7 - 0.04, DG[0] + 0.3, { x: 1240 })
  B.napis('bez taśmy: Direct Thermal', dt7 - 0.3, ZGR - 0.06, { x: 1240 })
  B.dz('uderzenie', s7 + 0.02, 1)
  B.dz('druk', s7, 0.4, { dl: 1.4 })
  B.dz('klik', rod, 0.8)
  B.dz('wysun', LI7, 0.4)
  B.dz('klik', tt7, 0.8)
  B.dz('dzwignia', DG[1] - 0.06, 0.8)
  B.dz('nasun', PRZ[0] + 0.3, 0.7)
  B.dz('klik', dt7, 0.8)
  B.dz('dzwignia', DD[1] - 0.04, 0.8)

  // ═════ 8a. Czarne i równe kreski: zielone zalanie z etykiety, odjazd do całej drukarki, GOTOWE ═════
  const got = T(8, 'gotowe')
  const zos = T(8, 'zostaw')
  const STO = zos + 0.3
  const ET8: V3 = [4 + P, 26.6, 24]
  const k8: Kl[] = [
    { t: ZGR - 0.1, az: 10, el: 18, d: 21 * U, cel: [3.8 + P, 25.6, 24.6], fov: 28 },
    { t: ZGR + 0.62, az: 5, el: 15, d: 25 * U, cel: [3.8 + P, 25.8, 24.4], fov: 28 },
    { t: got - 0.04, az: 0, el: 6, d: 115 * F, cel: [P, 24.9, 0], fov: 28 },
    { t: STO + 0.4, az: 0, el: 6, d: 119 * F, cel: [P, 24.9, 0], fov: 28 },
  ]
  const W8 = got
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(got + 0.4, k8, { dryf: 0 }), szer: 0.74 })
  const P8 = (t: number) => SKOK * 5 + 0.2 + wysun(t, ZGR - 0.1, ZGR + 0.7, SKOK * 2) + 4 * Math.max(0, t - ZGR - 0.6)
  B.ujecie({
    od: ZGR,
    krag: { p: ET8, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k8, { dryf: 0.4 })
      panel(d, zielony)
      d.barwiaca({ posuw: P8(t) })
      wyjscie(d, P8(t), [1], 15)
      s8w(d, c, oknoSlowa(t, W8, STO), '#FFFFFF', { dy: -0.9 * (1 - k(t, W8, W8 + 0.26, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, cien(c)) }
    },
  })
  B.napis('kreski czarne i równe', ZGR + 0.24, got - 0.3)
  B.dz('lampka', ZGR + 0.04, 1)
  B.dz('druk', ZGR, 0.4, { dl: 1 })
  B.dz('uderzenie', W8, 1)

  // ═════ 8b. Najniższe zaczernienie, przy którym druk jest jeszcze czarny: krok po kroku w dół, za nisko, jeden krok z powrotem ═════
  const naj = T(8, 'najniższe')
  const kto = T(8, 'którym')
  const wyr = T(8, 'wyraźny')
  const K8 = [naj + 0.12, naj + 0.42, naj + 0.72, kto + 0.06]
  const V8 = [D1, D1 - 1, D1 - 2, D1 - 3, D1 - 2]
  const GV = [1, 1, 1, 0.4, 1]
  const PV = (t: number) => SKOK * 6 + K8.reduce((s, a, i) => s + wysun(t, a, a + (i < 3 ? 0.24 : 0.4), SKOK * (i < 3 ? 1 : 1.56)), 0)
  const k8b: Kl[] = [
    { t: STO, az: 7, el: 2, d: 41, cel: [0, SY, 0], fov: 28 },
    { t: K8[2], az: 1, el: 1, d: 39.5, cel: [0, SY, 0], fov: 28 },
    { t: s9 + 0.3, az: -5, el: 1, d: 37.5, cel: [0.3, SY + 0.6, 0], fov: 28 },
  ]
  B.ujecie({
    od: STO,
    krag: { p: [4 + P, 25, 26.8], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k8b, { dryf: 0.5 })
      tylkoPustka(d)
      pasEtykiet(d, PV(t), rzedy(13, (i) => GV[Math.max(0, Math.min(4, i - 5))]))
      const n = krok(t, K8)
      ekran(d, 1, { e: 'liczba', karta: 2, nag: 'Print', nazwa: 'Darkness', v: V8[n], min: 0, max: 30, d: 1, traf: nac(t, K8) ? (n === 4 ? 1 : -1) : undefined }, t, -9)
      return { kadr: c, ust: swiatloStolu() }
    },
  })
  // zielona ramka: etykieta z najniższym zaczernieniem, przy którym kreski są jeszcze czarne
  const RA = Math.max(K8[3] + 0.42, wyr - 0.14)
  B.N.push({
    od: RA,
    doo: s9 + 0.3,
    el: (t, c) => {
      const y1 = GORA - 0.56 * SKOK
      const [a, b] = naEkran(c, [PAS_X + 0.06, y1 + 0.02, 0])
      const [e, f] = naEkran(c, [PAS_X + SZ - 0.06, y1 - SKOK - 0.02, 0])
      const s = lerp(1.12, 1, k(t, RA, RA + 0.22, OUT))
      const [mx, my] = [(a + e) / 2, (b + f) / 2]
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, RA, RA + 0.08) * (1 - k(t, s9 - 0.18, s9 - 0.08)) }}>
          <rect x={mx - ((e - a) / 2) * s} y={my - ((f - b) / 2) * s} width={(e - a) * s} height={(f - b) * s} rx={26} fill="none" stroke={ZIEL} strokeWidth={16} />
        </svg>
      )
    },
  })
  B.napis('najniższe zaczernienie', naj - 0.04, kto - 0.06, { x: SC_X, y: 30, rozm: 50 })
  B.napis('druk nadal wyraźny', kto + 0.02, s9 - 0.12, { x: SC_X, y: 30, rozm: 50 })
  B.dz('wysun', STO + 0.02, 0.4)
  K8.forEach((a) => {
    B.dz('klik', a, 0.8)
    B.dz('druk', a, 0.35, { dl: 0.24 })
  })
  B.dz('lampka', RA, 0.9)

  // ═════ 9. Dalej blado: czerwone zalanie i jeszcze raz do głowicy; starty pasek ═════
  const glo9 = T(9, 'głowica')
  const zuz = T(9, 'zużyta')
  const zgl = T(9, 'zgłoś')
  const k9: Kl[] = [
    { t: s9 - 0.1, az: -12, el: 9, d: 84 * F, cel: [P, 26, 6], fov: 28 },
    { t: glo9 + 0.3, az: -4, el: 10, d: 40 * F, cel: [3 + P, 27, 21], fov: 28 },
  ]
  const P9 = (t: number) => SKOK * 4 + 0.2 + wysun(t, s9 - 0.2, glo9 + 0.2, SKOK * 2)
  B.ujecie({
    od: s9 - 0.08,
    sc: zKodu(s9 - 0.08),
    poza: (d, t) => {
      const c = lot(t, k9)
      panel(d, zielony)
      d.barwiaca({ posuw: P9(t) })
      wyjscie(d, P9(t), [0.22])
      return { kadr: c, ust: czerwono(cien(c)) }
    },
  })
  const k9b: Kl[] = [
    { t: glo9 - 0.1, az: -24, el: -22, d: 34 * G, cel: [XS, 30.3, 18], fov: 28 },
    { t: zuz, az: -6, el: -34, d: 21 * G, cel: [XS, 30, 18.4], fov: 28 },
    { t: zgl + 0.3, az: 4, el: -36, d: 18.5 * G, cel: [XS, 30, 18.4], fov: 28 },
  ]
  B.ujecie({
    od: glo9 - 0.06,
    krag: { p: M(XS, 29, 20.4), dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k9b)
      gola(d)
      dodane(d).rysy.visible = true
      return { kadr: c, ust: czerwono(odSpodu(c)) }
    },
  })
  B.napis('dalej blado', T(9, 'dalej') - 0.04, glo9 - 0.1, { x: 520 })
  B.podpis('starty pasek grzejny', M(5.2 + P, RY, RZ), zuz - 0.3, zgl - 0.14, 300, 330)
  B.dz('uderzenie', s9 + 0.02, 0.9)
  B.dz('druk', s9, 0.4, { dl: 1.3 })
  B.dz('szum', glo9, 0.4)
  B.dz('lampka', zuz, 0.8)

  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: M(XS, RY, RZ) })
  return q
}

export const Zt610BladyWydruk = utworzFilm('ZT610', blado)
export const Zt620BladyWydruk = utworzFilm('ZT620', blado)
