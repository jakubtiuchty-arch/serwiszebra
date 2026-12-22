import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Ustawienia, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, k, lerp } from '../hc100/wspolne'
import { wysun } from '../zt231/Docisk'
import { IOQ, czerwono, jasno, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { EKR, EKR_Z, ET_X, GL_OS, SKOK, SZER, WAL, naPanelu, type Drukarka, type Wstega } from './model'
import { NAW_KAT, ZIEL, ZOLTE, cien, ekranPoWlaczeniu, haslo, oknoSlowa, otwarta, panel, przesunTasme, samaGlowica, scenaKoncowa, startPrzyciskiem, trzymaj, tylkoPustka, utworzFilm, zalane, type Budowa, type Koniec, type St } from './Zestaw'

// Blady wydruk na ZT510: kodów prawie nie widać.
// Motyw: wydruk nabiera czerni razem z kolejnymi krokami. Gęstość druku rośnie skokami: 0,19 (start) → 0,42 (po czyszczeniu) → 0,72 (DARKNESS)
// → 0,9 (PRINT SPEED) → pełna czerń na najostrzejszej etykiecie z testu FEED. Pas etykiet stoi obok ekranu LCD: każde kliknięcie to ciemniejsza etykieta.
// Sceny zmienia kod kreskowy: kreski rosną, aż zasłonią kadr.

/** gęstość druku po kolejnych krokach */
const G0 = 0.19
const G1 = 0.42
const G2 = 0.72
const G3 = 0.9
/** czytelna ciemność w ustawieniach i na etykiecie z testu */
const D0 = 15
const D1 = 18
const WYB = 2 // najostrzejsza etykieta: +2 względem ustawienia, 2 cale na sekundę

// ───────────────────────── własne dodatki do modelu ─────────────────────────

const KRESKI = (() => {
  const w: number[] = []
  let x = 7
  for (let i = 0; i < 57; i++) w.push(1 + ((x = (x * 31 + 17) % 101) % 4))
  return w
})()
type Tresc = { w: number; v: number } | null
/**
 * Etykieta z kodem na podkładzie (albo sama): g = gęstość druku (szara farba i ubytki), gruby = kreski zlewają się od nadmiaru ciepła.
 * tr = treść etykiety testu FEED (względne zaczernienie, prędkość); null = zwykła etykieta z numerem.
 */
const rysujEt = (c: CanvasRenderingContext2D, y0: number, SK: number, W: number, tr: Tresc, g: number, gruby: number, los: () => number) => {
  const H = SKOK * SK
  const m = 0.2 * SK
  c.fillStyle = '#FBFBF8'
  c.beginPath()
  c.roundRect(m, y0 + 0.15 * SK, W - 2 * m, H - 0.3 * SK, 0.16 * SK)
  c.fill()
  const q = plotno(W, H)
  const t = q.getContext('2d')!
  t.fillStyle = '#0C0D0F'
  const x0 = 0.6 * SK
  const sz = W - 2 * x0
  const j = sz / KRESKI.reduce((a, b) => a + b, 0)
  let x = x0
  KRESKI.forEach((n, i) => {
    if (i % 2 === 0) t.fillRect(x - gruby * j, 0.55 * SK, (n + 2 * gruby) * j, (tr ? 2.45 : 3.1) * SK)
    x += n * j
  })
  t.textBaseline = 'alphabetic'
  const f = (w: number, s: number) => `${w} ${s * SK}px InterHC, Inter, Arial, sans-serif`
  if (tr) {
    t.font = f(700, 0.56)
    t.fillText('Relative Darkness:', x0, 3.78 * SK)
    t.fillText('Print Speed:', x0, 4.62 * SK)
    t.textAlign = 'right'
    t.font = f(800, 0.74)
    t.fillText(tr.w > 0 ? `+${tr.w}` : tr.w < 0 ? `−${-tr.w}` : '0', x0 + sz, 3.82 * SK)
    t.fillText(String(tr.v), x0 + sz, 4.66 * SK)
  } else {
    t.textAlign = 'center'
    t.font = f(700, 0.66)
    t.fillText('5 901234 123457', W / 2, 4.5 * SK)
  }
  // za słabo dogrzane punkty: drobne ubytki w czerni
  t.globalCompositeOperation = 'destination-out'
  const ile = Math.round(9000 * (1 - g) ** 1.2)
  const pk = SK / 100
  for (let i = 0; i < ile; i++) {
    t.globalAlpha = 0.35 + 0.5 * los()
    t.fillRect(los() * W, los() * H, (2 + 3 * los()) * pk, (2 + 3 * los()) * pk)
  }
  c.globalAlpha = g
  c.drawImage(q, 0, y0)
  c.globalAlpha = 1
}
const losuj = (l: number) => () => (l = (l * 16807) % 2147483647) / 2147483647
/** pas etykiet: rząd i ma gęstość G[i] (rząd 0 = pierwsze 5,4 cm taśmy); tr = treść etykiet testu */
const PASY = new Map<string, THREE.Texture>()
export const pas = (G: number[], tr?: (i: number) => Tresc, gruby = (_: number) => 0) => {
  const kl = `${G.join(',')}|${tr ? JSON.stringify(G.map((_, i) => tr(i))) : ''}`
  let x = PASY.get(kl)
  if (!x) {
    const N = G.length
    const SK = N === 1 ? 160 : 100
    const kn = plotno(SZER * SK, N * SKOK * SK)
    const c = kn.getContext('2d')!
    c.fillStyle = '#E7D9B4'
    c.fillRect(0, 0, SZER * SK, N * SKOK * SK)
    const los = losuj(23)
    for (let i = 0; i < N; i++) rysujEt(c, (N - 1 - i) * SKOK * SK, SK, SZER * SK, tr?.(i) ?? null, G[i], gruby(i), los)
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
const ILE = 7 // −3 … +3
/** gęstość druku na etykietach testu przy 2 i 6 calach na sekundę */
const GT: Record<2 | 6, number[]> = { 2: [0.2, 0.32, 0.46, 0.62, 0.8, 1, 1], 6: [0.1, 0.17, 0.26, 0.37, 0.5, 0.64, 0.78] }
const pasTestu = (v: 2 | 6) => pas(GT[v], (i) => ({ w: i - 3, v }), (i) => (v === 2 && i === 6 ? 0.42 : 0))
/** rzędy pasa: gęstość rośnie od podanych rzędów */
const rzedy = (ile: number, g: (i: number) => number) => Array.from({ length: ile }, (_, i) => g(i))

/** obie ścianki brązowego paska w układzie głowicy (jak osad w modelu) */
const paskiGlowicy = () => {
  const [X0, X1] = [-2.48, 9.78]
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

type Dodane = { pasy: Record<2 | 6, THREE.Mesh>; wyb: THREE.Mesh; film: THREE.Mesh; rysy: THREE.Mesh }
const DODANE = new WeakMap<Drukarka, Dodane>()
const dodane = (d: Drukarka): Dodane => {
  const j = DODANE.get(d)
  if (j) return j
  const mat = (tx: THREE.Texture) => new THREE.MeshStandardMaterial({ map: tx, roughness: 0.62, transparent: true })
  const pasy = {} as Record<2 | 6, THREE.Mesh>
  for (const v of [2, 6] as const) {
    const g = new THREE.PlaneGeometry(SZER, ILE * SKOK)
    const uv = g.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * ILE)
    const m = new THREE.Mesh(g, mat(pasTestu(v)))
    m.castShadow = m.receiveShadow = true
    pasy[v] = m
  }
  const SK = 160
  const kn = plotno(SZER * SK, SKOK * SK)
  rysujEt(kn.getContext('2d')!, 0, SK, SZER * SK, { w: WYB, v: 2 }, 1, 0, losuj(5))
  const wyb = new THREE.Mesh(new THREE.PlaneGeometry(SZER, SKOK), mat(tekstura(kn)))
  wyb.castShadow = true
  // mokra warstwa alkoholu na wałku
  const film = new THREE.Mesh(
    new THREE.CylinderGeometry(WAL.r + 0.022, WAL.r + 0.022, 1, 64, 1, true).rotateZ(Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ color: '#7FA6BC', transparent: true, opacity: 0.42, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false })
  )
  film.renderOrder = 2
  // starty pasek: jasne rysy wzdłuż biegu etykiet na brązowym pasku głowicy (warstwa ochronna się ściera, s. 155)
  const rysy = new THREE.Mesh(paskiGlowicy(), new THREE.MeshStandardMaterial({ map: rysujRysy(), transparent: true, roughness: 0.6, side: THREE.DoubleSide, depthWrite: false }))
  rysy.renderOrder = 2
  d.glowica.add(rysy)
  const n: Dodane = { pasy, wyb, film, rysy }
  const G = [pasy[2], pasy[6], wyb, film]
  d.g.add(...G)
  const zeruj = () => {
    for (const m of G) {
      m.visible = false
      m.scale.set(1, 1, 1)
      m.rotation.set(0, 0, 0)
    }
    rysy.visible = false
  }
  zeruj()
  d.poZeruj.push(zeruj)
  DODANE.set(d, n)
  return n
}

/** patyczek: czubek w punkcie p, trzonek w stronę v */
const Z_OS = new THREE.Vector3(0, 0, 1)
const patyk = (d: Drukarka, p: V3, v: V3) => {
  d.patyczek.visible = true
  d.patyczek.position.set(...p)
  d.patyczek.quaternion.setFromUnitVectors(Z_OS, new THREE.Vector3(...v).normalize())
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

// ───────────────────────── stół: ekran LCD z lewej, pas etykiet z prawej ─────────────────────────

const SY = 60
/** linia druku tuż nad górnym brzegiem kadru */
const GORA = SY + 11.2
const PAS_X = 4.3
const SK_LCD = 1.28
const LCD_X = -8.3
/** pas etykiet wisi pionowo i zjeżdża w dół; G = gęstość kolejnych etykiet */
const pasEtykiet = (d: Drukarka, p: number, G: number[]) => {
  const t = d.tasmy[0]
  t.ustaw(0, 23, (s) => [0, GORA - s], PAS_X, p, 'kod', SZER)
  nadruk(t, pas(G))
}
const swiatloStolu = (kol = TLO): Ustawienia => jasno({ tlo: kol, podloga: false, klucz: [-14, 76, 48], cienCel: [0, SY, 0], cienR: 26, cien: 0.3, kluczSila: 1.7 })
const kStolu = (a: number, b: number): Kl[] => [
  { t: a, az: -7, el: 2, d: 41, cel: [0, SY, 0], fov: 28 },
  { t: b, az: 6, el: 1, d: 39.5, cel: [0, SY, 0], fov: 28 },
]

const blado = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  const zielony: St[] = ['g', null, null, null, null]
  /** ścieżka menu stoi nad ekranem LCD, nie na pasie etykiet */
  const SC_X = 560
  const sciezka = (czl: [string, number][], doo: number) => B.L.push({ od: czl[0][1], doo, x: SC_X, y: 26, rozm: 50, czl: true, grupy: czl.map(([tx, od], i) => ({ tx: i ? `  ›  ${tx}` : tx, od })) })

  // ═════ 1. Etykieta wychodzi z drukarki, a kod ledwo widać; żółte zalanie, BLADY WYDRUK ═════
  const ZOL = T(1, 'blado') + 0.02
  const P1 = (t: number) => SKOK * 3 + 0.2 + 6.2 * t
  const ET1: V3 = [4, 25.6, 25.4]
  const k1: Kl[] = [
    { t: 0, az: -30, el: 20, d: 15, cel: [3.6, 27, 23], fov: 28 },
    { t: 1.1, az: -20, el: 15, d: 20, cel: [3.6, 26.4, 23.4], fov: 28 },
    { t: ZOL + 0.4, az: -4, el: 10, d: 27, cel: [3.4, 26.4, 23], fov: 28 },
  ]
  const wyjscie = (d: Drukarka, p: number, G: number[], w = 15, o: { bok?: number; ugiecie?: number } = {}) => {
    d.etykiety({ posuw: p, wystaje: w, druk: 'kod', ugiecie: 0.85, ...o })
    nadruk(d.wydruk, pas(G))
  }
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
    { t: ZOL, az: 4, el: 6, d: 113, cel: [0, 24.7, 0], fov: 28 },
    { t: s2 + 0.3, az: -2, el: 6, d: 118, cel: [0, 24.7, 0], fov: 28 },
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
  B.podpis('kod ledwo widać', [6.4, 24.6, 26.2], T(1, 'kody') + 0.1, s2 - 0.12, 420, 60)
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
  const RAMA: V3 = [10.98, 30.1, 9.6]
  const k2: Kl[] = [
    { t: s2 - 0.1, az: 12, el: 3, d: 56, cel: [3, 27.4, 16], fov: 28 },
    { t: glo, az: 2, el: -5, d: 25, cel: [3.6, 29.6, 20], fov: 28 },
    { t: pdn - 0.1, az: -3, el: -4, d: 24, cel: [3.6, 29.8, 20], fov: 28 },
    { t: pdn + 0.75, az: -22, el: 16, d: 98, cel: [0, 27, 2], fov: 28 },
    { t: obr + 0.35, az: 16, el: 26, d: 66, cel: [5, 31, 11], fov: 28 },
    { t: gorD + 0.15, az: 34, el: 27, d: 48, cel: [6.4, 32, 12], fov: 28 },
    { t: tas + 0.1, az: 40, el: 26, d: 58, cel: [6.4, 30.6, 7], fov: 28 },
    { t: ety + 0.35, az: 46, el: 21, d: 58, cel: [6.4, 29.4, 5], fov: 28 },
    { t: met, az: 62, el: 9, d: 34, cel: [8.6, 30, 10.4], fov: 28 },
    { t: pot + 0.3, az: 68, el: 6, d: 28, cel: [9, 30, 10.6], fov: 28 },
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
        przesunTasme(d, 60 * wt)
      }
      const cof = k(t, tas + 0.12, ety + 0.02, IO)
      const we = k(t, ety, ety + 0.6, IN)
      if (we < 1) {
        const w = lerp(6, -14, cof)
        wyjscie(d, SKOK * 9 + 0.2 + w - 6, [G0], w, { bok: 70 * we })
        d.prowadnica.position.x = ET_X + d.SZ
      } else {
        d.tasma.g.visible = d.wydruk.g.visible = false
        d.rolka.visible = false
      }
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.podpis('głowica', [9.3, 31.4, 20.3], glo - 0.06, pdn - 0.12, 150, -250)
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

  // ═════ 3b. Sama głowica od spodu: patyczek szoruje brązowy pasek krótkimi ruchami, kamera obchodzi głowicę ═════
  const pat = T(3, 'patyczkiem')
  const alk = T(3, 'alkoholem')
  const przt = T(3, 'przetrzyj')
  const bra = T(3, 'brązowy')
  const OD3 = pot + 0.06
  const CA = przt - 0.12
  const CB = s4 - 0.36
  const RY = 30.619
  const RZ = 19.07
  const env = (t: number) => k(t, CA, CA + 0.15) * (1 - k(t, CB - 0.12, CB))
  /** szorowanie: krótkie ruchy tam i z powrotem, przesuwają się w prawo */
  const xS = (t: number) => lerp(-2.2, 9.7, k(t, CA, CB, Easing.bezier(0.3, 0.1, 0.7, 0.9))) + 0.85 * Math.sin((t - CA) * 2 * Math.PI * 3.4) * env(t)
  const zasieg = (t: number) => {
    let m = -9
    for (let i = 0; i <= 80; i++) m = Math.max(m, xS(lerp(CA, Math.min(t, CB), i / 80)))
    return t < CA ? -9 : t >= CB - 0.05 ? 11 : m
  }
  const k3: Kl[] = [
    { t: OD3, az: 40, el: -14, d: 40, cel: [3.6, 30.7, 17], fov: 28 },
    { t: alk, az: 24, el: -26, d: 30, cel: [3.6, 30.3, 18.4], fov: 28 },
    { t: CA, az: 8, el: -34, d: 25.5, cel: [3.6, 30.2, 18.8], fov: 28 },
    { t: s4 + 0.3, az: -20, el: -32, d: 25, cel: [3.6, 30.2, 18.8], fov: 28 },
  ]
  B.ujecie({
    od: OD3,
    krag: { p: RAMA, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k3)
      samaGlowica(d, -NAW_KAT)
      d.brud(zasieg(t))
      const wej = 1 - k(t, pat - 0.2, pat + 0.95, Easing.out(Easing.poly(2.6)))
      const wyc = k(t, CB, CB + 0.34, IN)
      if (t > pat - 0.2 && wyc < 1) patyk(d, [xS(t) + 9 * wyc, RY - 0.38 - 16 * wej - 3 * wyc, RZ + 0.1 + 9 * wej + 5 * wyc], [lerp(0.5, 0.05, k(xS(t), 0, 9, (v) => v)), -0.75, 0.55])
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, klucz: [12, 8, 46], cienR: 13, cienCel: [3.6, RY, RZ], niebo: 1.5, otoczenie: 0.6 }) }
    },
  })
  B.napis('alkohol izopropylowy 99,7%', alk - 0.06, przt - 0.06)
  B.podpis('brązowy pasek', [6.4, RY, RZ], bra - 0.06, s4 - 0.14, 330, -260)
  B.dz('szum', OD3, 0.4)
  B.dz('wysun', pat + 0.1, 0.4)
  for (let i = 0; i < 5; i++) B.dz('wysun', CA + 0.12 + i * 0.294, 0.35, { tempo: 1.25 })

  // ═════ 4. Wałek: obraca się pod patyczkiem, potem alkohol odparowuje ═════
  const obc = T(4, 'obracając')
  const poc = T(4, 'poczekaj')
  const WA = T(4, 'też') - 0.14
  const WB = poc - 0.02
  const SCH: [number, number] = [T(4, 'aż') - 0.1, s5 - 0.18]
  const [WX0, WX1] = [-2.95, 10.3]
  const xW = (t: number) => lerp(-2.7, 10, k(t, WA, WB, Easing.bezier(0.4, 0.1, 0.6, 0.9)))
  const k4: Kl[] = [
    { t: s4 - 0.1, az: -28, el: 26, d: 28, cel: [3.4, 28.4, 19.4], fov: 28 },
    { t: obc, az: -22, el: 38, d: 19.5, cel: [2.6, 28.1, 19.4], fov: 28 },
    { t: WB, az: -15, el: 40, d: 20, cel: [4, 28.1, 19.4], fov: 28 },
    { t: s5 + 0.3, az: -3, el: 36, d: 18, cel: [4, 28.1, 19.4], fov: 28 },
  ]
  const kat4 = (t: number) => 3.4 * Math.max(0, Math.min(t, WB) - WA)
  B.ujecie({
    od: s4 - 0.08,
    krag: { p: [3.6, RY, RZ], dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k4)
      d.otworz(1)
      otwarta(d, 1)
      panel(d, zielony)
      d.tasma.g.visible = d.wydruk.g.visible = false
      d.rolka.visible = d.wieszak.visible = false
      const x = xW(t)
      d.brudnyWalek(t < WA ? -9 : x)
      d.walek.rotation.x += kat4(t)
      const [, wy, wz] = d.WALEK
      const od = 1.08 + 0.05 * Math.sin(t * 31) * k(t, WA, WA + 0.2) * (1 - k(t, WB - 0.15, WB)) + 16 * (1 - k(t, WA - 0.62, WA, OUT)) + 17 * k(t, WB, WB + 0.5, IN)
      if (t > WA - 0.62 && t < WB + 0.5) patyk(d, [x, wy + od * Math.sin(0.9), wz + od * Math.cos(0.9)], [lerp(0.55, -0.3, k(x, 2, 9, (v) => v)), 0.62, 0.7])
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
      const x = -2.2
      const u = k(t, obc - 0.06, obc + 0.4, OUT)
      const wy = k(t, poc - 0.12, poc + 0.06, IN)
      const p = (a: number): [number, number] => naEkran(c, [x + 1.3 * Math.cos(a), WAL.y + 1.75 * Math.cos(a), WAL.z + 1.75 * Math.sin(a)])
      const f = 0.12 * Math.sin((t - obc) * 5)
      const [A0, A1] = [-0.75 + f, lerp(-0.7, 1.45, u) + f]
      const n = 30
      const P = Array.from({ length: n + 1 }, (_, i) => p(lerp(A0, A1, i / n)))
      const [ex, ey] = P[n]
      const [px, py] = P[n - 3]
      const g = (Math.atan2(ey - py, ex - px) * 180) / Math.PI
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, obc - 0.08, obc + 0.04) * (1 - wy) }}>
          <path d={`M${P.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join('L')}`} fill="none" stroke={ZOLTE} strokeWidth={20} strokeLinecap="round" />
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
  const wej5 = T(5, 'wejdź')
  const LCD5 = wej5 - 0.02
  const P5 = (t: number) => SKOK * 4 + 0.2 + wysun(t, s5 - 0.2, LCD5 + 0.2, SKOK * 2.6)
  const k5: Kl[] = [
    { t: s5 - 0.1, az: 18, el: 14, d: 34, cel: [3.4, 26, 22], fov: 28 },
    { t: LCD5 - 0.3, az: 6, el: 11, d: 31, cel: [2.6, 26.4, 22], fov: 28 },
    { t: LCD5 + 0.4, az: -4, el: 6, d: 34, cel: [-2, 30, 23], fov: 28 },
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

  // ═════ 5b. SETTINGS › DARKNESS: każde kliknięcie to ciemniejsza etykieta; skala 0–30 ═════
  const ust5 = T(5, 'ustawienia')
  const pod5 = T(5, 'podnieś')
  const zac5 = T(5, 'zaczernienie')
  const kil = T(5, 'kilka')
  const ska = T(5, 'skala')
  const zer = T(5, 'zera')
  const trz = T(5, 'trzydziestu')
  const DAR = pod5 - 0.04
  const KLIK = [kil - 0.06, kil + 0.22, kil + 0.5]
  const krok = (t: number, K: number[]) => K.filter((a) => t >= a).length
  const PS = SKOK * 6
  const P5b = (t: number) => PS + KLIK.reduce((s, a) => s + wysun(t, a, a + 0.24, SKOK), 0)
  const GK = [G1, 0.52, 0.62, G2]
  const k5b = kStolu(LCD5, s6 + 0.3)
  /** przelot ekranu: nadlatuje z głębi, odlatuje do kamery */
  const ekran = (d: Drukarka, i: number, e: Parameters<Drukarka['plansza']>[1], t: number, od: number, doo: number, y = 0, skad: 'glab' | 'lewa' = 'glab') => {
    if (t < od || t > doo + 0.24) return
    const we = k(t, od, od + 0.34, OUT)
    const wy = k(t, doo - 0.1, doo + 0.22, IN)
    const [x0, z0] = skad === 'glab' ? [LCD_X, lerp(-40, 0, we)] : [lerp(LCD_X - 26, LCD_X, we), 0]
    d.plansza(i, e, [x0 - 3 * wy, SY + y, z0 + 30 * wy], [0, 0.12, 0], SK_LCD, (skad === 'glab' ? k(we, 0, 0.3) : 1) * (1 - k(wy, 0.1, 0.55)))
  }
  B.ujecie({
    od: LCD5,
    krag: { p: H.EKR, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k5b, { dryf: 0.5 })
      tylkoPustka(d)
      pasEtykiet(d, P5b(t), rzedy(10, (i) => (i < 3 ? G0 : GK[Math.max(0, Math.min(3, i - 5))])))
      if (t < DAR + 0.3) d.plansza(0, { e: 'menu', wyb: 0, traf: t > ust5 + 0.14 && t < ust5 + 0.5 }, [LCD_X - 3 * k(t, DAR - 0.1, DAR + 0.22, IN), SY, 30 * k(t, DAR - 0.1, DAR + 0.22, IN)], [0, 0.12, 0], SK_LCD, 1 - k(t, DAR - 0.05, DAR + 0.12))
      const n = krok(t, KLIK)
      ekran(d, 1, { e: 'pozycja', naz: 'DARKNESS', war: `${D0 + n}.0`, traf: KLIK.some((a) => t >= a && t < a + 0.14) }, t, DAR, 1e9)
      return { kadr: c, ust: swiatloStolu() }
    },
  })
  sciezka([['SETTINGS', ust5], ['DARKNESS', zac5 - 0.1]], s6 - 0.12)
  B.dz('wysun', LCD5 + 0.1, 0.4)
  B.dz('klik', ust5 + 0.14, 0.7)
  B.dz('wysun', DAR + 0.1, 0.4)
  KLIK.forEach((a, i) => {
    B.dz('klik', a, 0.8)
    B.dz('druk', a, 0.35, { dl: 0.24 })
    if (i === 2) B.dz('dotyk', a + 0.24, 0.6)
  })
  // skala zaczernienia: pasek od bieli do czerni, 0–30, wskaźnik na ustawionej wartości
  B.N.push({
    od: ska - 0.1,
    doo: s6 - 0.02,
    el: (t) => {
      const we = k(t, ska - 0.08, ska + 0.2, OUT)
      const u = k(t, zer - 0.25, trz + 0.1, IO)
      const [x0, w, y, h] = [170, 760, 838, 74]
      const px = x0 + (w * lerp(0, D1, u)) / 30
      const licz = (tx: string, x: number, a: number) => (
        <text x={x} y={y + h + 72} textAnchor="middle" fontSize={58} fontWeight={750} fill={TUSZ} opacity={k(t, a, a + 0.14)} style={{ letterSpacing: '-0.02em' }}>
          {tx}
        </text>
      )
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, ska - 0.08, ska + 0.06) * (1 - k(t, s6 - 0.2, s6 - 0.04)), transform: `translateY(${40 * (1 - we)}px)` }}>
          <defs>
            <linearGradient id="czern510" x1="0" x2="1">
              <stop offset="0" stopColor="#FFFFFF" />
              <stop offset="1" stopColor="#0C0D0F" />
            </linearGradient>
          </defs>
          <rect x={x0} y={y} width={w} height={h} rx={16} fill="url(#czern510)" stroke={TUSZ} strokeWidth={6} />
          <path d={`M${px} ${y + h * 0.42}l-26 -46a30 30 0 1 1 52 0Z`} fill={ZIEL} stroke="#FFFFFF" strokeWidth={6} strokeLinejoin="round" />
          {licz('0', x0 + 14, zer - 0.08)}
          {licz('30', x0 + w - 22, trz - 0.08)}
        </svg>
      )
    },
  })
  B.dz('wysun', ska, 0.4)
  B.dz('dotyk', trz + 0.1, 0.6)

  // ═════ 6a. Szybki pas zwalnia, a druk robi się ciemniejszy ═════
  const zwo = T(6, 'zwolnij')
  const pre = T(6, 'prędkość')
  const LCD6 = pre - 0.06
  const ZW = zwo + 0.3
  const v6: [number, number][] = [[s6 - 0.3, 30], [ZW - 0.1, 30], [ZW + 0.5, 8], [99, 8]]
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
  const P6 = (t: number) => 15.6 + calka(v6, t)
  const R6 = Math.ceil(P6(ZW + 0.2) / SKOK)
  const k6: Kl[] = [
    { t: s6 - 0.1, az: -38, el: 12, d: 38, cel: [3, 26, 21.5], fov: 28 },
    { t: LCD6 + 0.4, az: -18, el: 16, d: 28, cel: [3.6, 26, 22.6], fov: 28 },
  ]
  B.ujecie({
    od: s6 - 0.08,
    krag: { p: [PAS_X + 5.1, SY, 0], dl: 0.38 },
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

  // ═════ 6b. PRINT SPEED w tym samym menu: pas zwalnia przy każdym kliknięciu ═════
  const tym = T(6, 'tym')
  const KLS = [pre + 0.32, pre + 0.56, pre + 0.8]
  const vS: [number, number][] = [[LCD6 - 0.3, 24], [KLS[0], 24], [KLS[0] + 0.16, 18], [KLS[1], 18], [KLS[1] + 0.16, 12], [KLS[2], 12], [KLS[2] + 0.16, 6], [99, 6]]
  const PSS = (t: number) => 21.6 + calka(vS, t)
  const GS = [G2 - 0.1, G2, 0.82, G3]
  const RS = KLS.map((a) => Math.ceil(PSS(a) / SKOK))
  const k6b = kStolu(LCD6, s7 + 0.3)
  B.ujecie({
    od: LCD6,
    krag: { p: [4, 26.4, 23.6], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6b, { dryf: 0.5 })
      tylkoPustka(d)
      pasEtykiet(d, PSS(t), rzedy(RS[2] + 4, (i) => GS[RS.filter((r) => i >= r).length]))
      const n = krok(t, KLS)
      // „w tym samym menu”: ekran PRINT SPEED zjeżdża niżej, nad nim staje DARKNESS
      const dw = k(t, tym - 0.24, tym + 0.16, IO)
      d.plansza(2, { e: 'pozycja', naz: 'PRINT SPEED', war: `${6 - n}.0`, traf: KLS.some((a) => t >= a && t < a + 0.14) }, [LCD_X, SY - 4.9 * dw, 0], [0, 0.12, 0], SK_LCD, 1)
      if (dw > 0.01) d.plansza(1, { e: 'pozycja', naz: 'DARKNESS', war: `${D1}.0` }, [LCD_X, SY + 3.7 + 14 * (1 - dw), 0], [0, 0.12, 0], SK_LCD, 1)
      return { kadr: c, ust: swiatloStolu() }
    },
  })
  sciezka([['SETTINGS', LCD6 + 0.26], ['PRINT SPEED', pre + 0.24]], tym - 0.24)
  B.napis('to samo menu: SETTINGS', tym - 0.02, s7 - 0.12, { x: SC_X, y: 22, rozm: 50 })
  for (const a of KLS) B.dz('klik', a, 0.8)
  B.dz('druk', LCD6, 0.35, { dl: s7 - LCD6 - 0.2 })
  B.dz('wysun', tym, 0.45)

  // ═════ 7. Test FEED: lot od ekranu do przycisku, włączanie z przytrzymanym FEED, puść, gdy zgaśnie pierwsza dioda (s. 177) ═════
  const tes = T(7, 'test')
  const wylP = T(7, 'wyłącz') + 0.1
  const prz = T(7, 'przytrzymaj')
  const WL = T(7, 'włącz') + 0.1
  const pus = T(7, 'puść')
  const GAS = T(7, 'pierwsza') + 0.14
  const PUSC = GAS + 0.3
  const A7 = wylP - 0.42
  const FEED = H.GUZ(1)
  const k7: Kl[] = [
    { t: s7 - 0.1, az: 14, el: 6, d: 26, cel: naPanelu(EKR.x, EKR.y - 0.6, EKR_Z), fov: 27 },
    { t: s7 + 0.7, az: -16, el: 9, d: 74, cel: [-3.4, 27, 22], fov: 27 },
    { t: tes - 0.25, az: -6, el: 3, d: 24, cel: [FEED[0], FEED[1] + 1.4, FEED[2]], fov: 27 },
    { t: A7 + 0.4, az: -2, el: 2, d: 21, cel: [FEED[0], FEED[1] + 1.2, FEED[2]], fov: 27 },
  ]
  B.ujecie({
    od: s7 - 0.08,
    krag: { p: [LCD_X, SY - 4, 0], dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k7)
      panel(d, zielony)
      d.pokaz({ e: 'gotowa' })
      d.barwiaca({})
      wyjscie(d, SKOK * 7 + 0.2, [G3], 5.2)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.podpis('FEED', [FEED[0], FEED[1] + 0.5, FEED[2]], T(7, 'pokaże') + 0.04, A7 - 0.08, 330, -210)
  B.napis('test druku', T(7, 'najlepsze') + 0.1, T(7, 'pokaże') - 0.04)
  B.dz('uderzenie', s7 + 0.02, 0.6)
  B.dz('szum', s7 + 0.5, 0.4)
  B.dz('dotyk', T(7, 'pokaże') + 0.06, 0.7)
  const POLOWA = pus - 0.02
  const { poza: gora } = startPrzyciskiem(B, { a: A7, b: POLOWA, wyl: wylP, hold: prz + 0.1, wl: WL, pusc: PUSC, guz: [1], krag: { p: FEED, dl: 0.36 } })
  for (const r of B.R) delete r.poza
  const k7b: Kl[] = [
    { t: POLOWA, az: 5, el: 5, d: 49, cel: [-8.6, 28.5, 24.2], fov: 28 },
    { t: GAS, az: 16, el: 6, d: 40, cel: [-10.4, 30.7, 23.6], fov: 28 },
    { t: s8 + 0.3, az: 20, el: 6, d: 37.5, cel: [-10.4, 30.7, 23.6], fov: 28 },
  ]
  const LED1 = H.LED(1)
  B.ujecie({
    od: POLOWA,
    poza: (d, t) => {
      gora(d, t)
      const c = lot(t, k7b)
      const st: St[] = t < GAS ? ['g', 'y', 'y', 'y', 'y'] : t < GAS + 0.36 ? ['g', null, 'y', 'y', 'y'] : zielony
      panel(d, st)
      ekranPoWlaczeniu(d, t - WL)
      d.wcisnij(1, trzymaj(t, prz + 0.1, PUSC))
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.napis('wyłącz', wylP - 0.12, prz - 0.1, { x: 480, y: 20, rozm: 56 })
  B.napis('przytrzymaj FEED', prz - 0.04, POLOWA - 0.3, { x: 1440, y: 20, rozm: 56 })
  B.napis('włącz', WL - 0.12, POLOWA - 0.3, { x: 480, y: 20, rozm: 56 })
  B.podpis('pierwsza dioda', [LED1[0] + 0.1, LED1[1] - 0.42, LED1[2]], T(7, 'gdy') + 0.05, s8 - 0.14, -560, 70)
  B.podpis('puść FEED', [FEED[0], FEED[1] - 0.6, FEED[2]], PUSC - 0.06, s8 - 0.14, -500, -60)
  B.dz('lampka', GAS, 0.9)
  B.dz('klik', PUSC, 0.8)

  // ═════ 8a. Najmocniejsze wejście muzyki (39,0 s): drukarka wyrzuca etykiety, każda ciemniejsza ═════
  const TAB = T(8, 'etykiety') - 0.04
  const V8: [number, number] = [s8 - 0.04, TAB + 0.3]
  const P8 = (t: number) => 0.2 + wysun(t, V8[0], V8[1], SKOK * 7)
  const k8: Kl[] = [
    { t: s8 - 0.1, az: 22, el: 8, d: 42, cel: [3.6, 27, 22], fov: 28 },
    { t: TAB + 0.4, az: 4, el: 6, d: 52, cel: [3.8, 20, 23], fov: 28 },
  ]
  B.ujecie({
    od: s8 - 0.1,
    sc: zKodu(s8 - 0.1, 0.36),
    poza: (d, t) => {
      const c = lot(t, k8)
      panel(d, zielony)
      const p = P8(t)
      d.barwiaca({ posuw: p })
      d.etykiety({ posuw: p, wystaje: Math.min(31, 0.4 + p), druk: 'kod', ugiecie: 1.1 })
      nadruk(d.wydruk, pasTestu(2))
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.dz('uderzenie', s8 + 0.04, 1)
  B.dz('druk', s8, 0.5, { dl: 1.2, tempo: 1.2 })

  // ═════ 8b. Dwa pasy testu: zaczernienie −3…+3, prędkość 2 i 6; kamera jedzie od bladych do czarnych ═════
  const roz = T(8, 'różnym')
  const pr8 = T(8, 'prędkością')
  const wyb = T(8, 'wybierz')
  const naj = T(8, 'najostrzejszą')
  const ust8 = T(8, 'ustaw')
  const war8 = T(8, 'wartości')
  const AX = -6.1
  const BX = 6.1
  /** środek etykiety i (0 = −3 … 6 = +3) na pasie */
  const yE = (i: number) => SY + (i - 3) * SKOK
  const YW = yE(WYB + 3)
  const ZIE = naj - 0.02
  const k8b: Kl[] = [
    { t: TAB, az: 10, el: -3, d: 32, cel: [AX + 4.4, yE(0.3), 0], fov: 28 },
    { t: roz + 0.2, az: 5, el: 0, d: 33, cel: [AX + 4.8, yE(1.6), 0], fov: 28 },
    { t: pr8 - 0.1, az: 0, el: 1, d: 37, cel: [AX + 6.6, yE(3.6), 0], fov: 28 },
    { t: pr8 + 0.45, az: -4, el: 2, d: 45, cel: [4.8, yE(4.2), 0], fov: 28 },
    { t: wyb + 0.1, az: -4, el: 1, d: 43, cel: [3.6, yE(4.7), 0], fov: 28 },
    { t: ZIE + 0.25, az: 0, el: 0, d: 40, cel: [0, YW, 0], fov: 28 },
    { t: s9 + 0.3, az: 5, el: 0, d: 39, cel: [0, YW, 0], fov: 28 },
  ]
  /** najostrzejsza etykieta: wychodzi z pasa do przodu, potem robi miejsce ekranom */
  const najlepsza = (d: Drukarka, t: number) => {
    const { wyb: m } = dodane(d)
    const u = k(t, wyb + 0.12, ZIE + 0.3, IO)
    const w = k(t, ust8 - 0.16, ust8 + 0.24, IO)
    m.visible = t > wyb + 0.1
    m.position.set(lerp(lerp(AX, 0, u), 8.6, w), YW, lerp(lerp(0.06, 14, u), 1, w))
    m.scale.setScalar(lerp(1, 1.34, w))
    m.rotation.y = -0.1 * w
  }
  B.ujecie({
    od: TAB,
    krag: { p: [4, 20, 26.6], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k8b, { dryf: 0.4 })
      tylkoPustka(d)
      const { pasy } = dodane(d)
      pasy[2].visible = pasy[6].visible = true
      pasy[2].position.set(AX, SY - 3 * (1 - k(t, TAB, TAB + 0.7, OUT)), 0)
      pasy[6].position.set(BX, SY - 44 * (1 - k(t, pr8 - 0.12, pr8 + 0.5, OUT)), 0)
      najlepsza(d, t)
      return { kadr: c, ust: { ...swiatloStolu(), cienCel: [0, yE(4), 0], klucz: [-14, 88, 48] } }
    },
  })
  B.napis('różne zaczernienie', T(8, 'zaczernieniem') - 0.2, pr8 - 0.14, { x: 1500, y: 470 })
  B.napis('różna prędkość', pr8 + 0.22, wyb - 0.02, { x: 1600, y: 470, rozm: 58 })
  B.dz('wysun', TAB + 0.1, 0.4)
  B.dz('nasun', pr8 + 0.3, 0.7)

  // ═════ 8c. Najostrzejsza etykieta: zielone zalanie, jej wartości trafiają do menu ═════
  B.ujecie({
    od: ZIE,
    krag: { p: [AX, YW, 0], dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k8b, { dryf: 0.4 })
      tylkoPustka(d)
      najlepsza(d, t)
      const Y = YW - SY
      ekran(d, 3, { e: 'pozycja', naz: 'DARKNESS', war: `${t < ust8 + 0.36 ? D1 : D1 + WYB}.0`, traf: t > ust8 + 0.36 && t < ust8 + 0.52 }, t, ust8 - 0.1, 1e9, Y + 4.3, 'lewa')
      ekran(d, 4, { e: 'pozycja', naz: 'PRINT SPEED', war: t < war8 + 0.26 ? '3.0' : '2.0', traf: t > war8 + 0.26 && t < war8 + 0.42 }, t, war8 - 0.24, 1e9, Y - 4.3, 'lewa')
      return { kadr: c, ust: { ...swiatloStolu(ZIEL), cienCel: [0, YW, 0], klucz: [-14, 88, 48] } }
    },
  })
  B.napis('najostrzejsza', naj + 0.24, ust8 - 0.2)
  B.napis('ustaw jej wartości', ust8 + 0.06, s9 - 0.12, { x: 1395, y: 130 })
  B.dz('lampka', ZIE + 0.04, 0.9)
  B.dz('uderzenie', ZIE + 0.3, 0.8)
  B.dz('wysun', ust8, 0.45)
  B.dz('klik', ust8 + 0.36, 0.8)
  B.dz('wysun', war8 - 0.14, 0.45)
  B.dz('klik', war8 + 0.26, 0.8)

  // ═════ 9. Dalej blado: czerwone zalanie i jeszcze raz przez wylot do głowicy ═════
  const glo9 = T(9, 'głowica')
  const zuz = T(9, 'zużyta')
  const zgl = T(9, 'zgłoś')
  const k9: Kl[] = [
    { t: s9 - 0.1, az: -14, el: 9, d: 84, cel: [0, 26, 6], fov: 28 },
    { t: glo9 + 0.3, az: -4, el: 10, d: 40, cel: [3, 27, 20], fov: 28 },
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
    { t: glo9 - 0.1, az: -26, el: -26, d: 34, cel: [3.6, 30.5, 18.6], fov: 28 },
    { t: zuz, az: -6, el: -38, d: 21, cel: [3.6, 30.4, 18.9], fov: 28 },
    { t: zgl + 0.3, az: 4, el: -40, d: 18, cel: [3.6, 30.4, 18.9], fov: 28 },
  ]
  B.ujecie({
    od: glo9 - 0.06,
    krag: { p: [3.6, 29.4, 20.3], dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k9b)
      samaGlowica(d, -NAW_KAT)
      dodane(d).rysy.visible = true
      return { kadr: c, ust: czerwono({ ...cien(c), podloga: false, klucz: [12, 8, 46], cienR: 13, cienCel: [3.6, RY, RZ], niebo: 1.5, otoczenie: 0.6 }) }
    },
  })
  B.napis('dalej blado', T(9, 'dalej') - 0.04, glo9 - 0.1)
  B.podpis('starty pasek grzejny', [5.2, RY, RZ], zuz - 0.3, zgl - 0.14, 300, 330)
  B.dz('uderzenie', s9 + 0.02, 0.9)
  B.dz('druk', s9, 0.4, { dl: 1.3 })
  B.dz('szum', glo9, 0.4)
  B.dz('lampka', zuz, 0.8)

  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: [3.6, RY, RZ], F: 1.15, przes: [-3.4, 5, 0] })
  return q
}

export const Zt510BladyWydruk = utworzFilm('ZT510', blado)
