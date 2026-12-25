import React from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { Kursor, Obwod } from '../zd220/kableNakladki'
import { DRUK, monitorOkien, warstwa } from '../zd220/okna'
import { IOQ, bieg, jasno, krzywa, lerp3, lot, type Kl } from './Film'
import { pasek } from './Goraco'
import { SKOK, type Drukarka } from './model'
import { BLEDY, GORA200, GOTOWA, KL, RDY, bezObudowy, kadry200, poz } from './Zestaw200'
import type { StanLcd } from './lcd200'
import { Budowa, ZIEL, ZOLTE, cien, haslo, oknoSlowa, panel, samaGlowica, scenaKoncowa, trzymaj, utworzFilm, wBok, wcis, zalane, type Koniec, type St } from './Zestaw'
import type { Poza } from './Zasoby'

// ZT220 i ZT230: głowica za gorąca (STATUS świeci na żółto cały czas, ZT230: PRINT HEAD OVERTEMP / PRINTING HALTED).
// Motyw: poziom temperatury. Żółta powierzchnia stoi za drukarką jak ciecz w słupku termometru: podnosi się, dochodzi do głowicy
// i zatrzymuje druk w połowie etykiety, potem opada. Im ciaśniej wokół drukarki, tym poziom wyższy; ta sama powierzchnia staje
// na 40 °C, a na końcu schodzi o stopień z każdym zmniejszeniem prędkości i zaczernienia.

const GOR: St[] = ['y', null, null, null, null]
/** komunikat z ekranu ZT230 */
const OVER = BLEDY.goraca.lcd
/** środek paska grzejnego podniesionej głowicy i środek opuszczonej głowicy (świat) */
const PAS: V3 = [2.7, 16.48, 16.14]
const GLOW: V3 = [2.7, 15.4, 16.6]

// ───────────────────────── powierzchnia ─────────────────────────

/** poziom w px od góry kadru: klatki [chwila, y] */
type Tor = [number, number][]
const poziom = (P: Tor) => {
  const [T, V] = [P.map((p) => p[0]), P.map((p) => p[1])]
  return (t: number) => krzywa(T, V, t, false)
}
/** powierzchnia faluje tym mocniej, im szybciej szła przed chwilą */
const fala = (y: (t: number) => number, t: number) => {
  let s = 0
  for (let i = 0; i < 9; i++) s += Math.abs(y(t - i * 0.11) - y(t - i * 0.11 - 0.05)) * Math.exp(-i * 0.42)
  return 24 * Math.tanh(s / 90)
}
const brzeg = (y: number, a: number, t: number) =>
  Array.from({ length: 81 }, (_, i) => {
    const x = i * 24
    return `${x} ${(y + a * (Math.sin(x * 0.0052 + t * 6.4) + 0.42 * Math.sin(x * 0.0117 - t * 8.7))).toFixed(1)}`
  }).join('L')
/** wycinek pod powierzchnią (albo nad nią) do pola sc */
const podTafla = (y: (t: number) => number, nad = false) => (t: number) => {
  const h = y(t)
  const a = fala(y, t)
  if (nad) return h > 1080 + 1.5 * a ? null : h < -1.5 * a ? 'M0 0Z' : `M${brzeg(h, a, t)}V0H0Z`
  return h < -1.5 * a ? null : h > 1080 + 1.5 * a ? 'M0 0Z' : `M${brzeg(h, a, t)}V1080H0Z`
}
/** nowe ujęcie odsłania się nad opadającą powierzchnią */
const opada = (a: number, dl = 0.5) => (t: number) => lerp(-40, 1130, k(t, a, a + dl, IOQ))
/** jasna kreska na powierzchni, gdy po obu jej stronach są różne ujęcia */
const kreska = (B: Budowa, a: number, y: (t: number) => number, dl = 0.5) =>
  B.N.push({
    od: a,
    doo: a + dl + 0.1,
    el: (t) => {
      const h = y(t)
      if (h < -30 || h > 1110) return null
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          <path d={`M${brzeg(h, fala(y, t), t)}`} fill="none" stroke="#FFFFFF" strokeWidth={12} />
        </svg>
      )
    },
  })
/** droga etykiet (cm) przy prędkości zmieniającej się liniowo między klatkami [chwila, cm/s] */
const droga = (V: [number, number][]) => (t: number) => {
  let s = 0
  for (let i = 0; i < V.length - 1; i++) {
    const [a, va] = V[i]
    const [b, vb] = V[i + 1]
    if (t <= a) break
    const u = Math.min(t, b) - a
    s += va * u + ((vb - va) * u * u) / (2 * (b - a))
  }
  const [a, v] = V[V.length - 1]
  return s + (t > a ? v * (t - a) : 0)
}

// ───────────────────────── miękka podkładka ─────────────────────────

const PIANKA = new WeakMap<Drukarka, THREE.Mesh>()
const pianka = (d: Drukarka) => {
  let m = PIANKA.get(d)
  if (!m) {
    m = new THREE.Mesh(new RoundedBoxGeometry(34, 5.2, 51, 5, 1.5), new THREE.MeshStandardMaterial({ color: '#B9C6CE', roughness: 0.96 }))
    m.castShadow = m.receiveShadow = true
    m.visible = false
    d.g.add(m)
    const q = m
    d.poZeruj.push(() => (q.visible = false))
    PIANKA.set(d, m)
  }
  return m
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const Z230 = H.w === 'ZT230'
  const { ED, DP } = kadry200(H)
  const L0 = H.LED(0)
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  const lcd = (d: Drukarka, s: StanLcd) => Z230 && d.lcd(s)

  // ═════ 1–3a. Poziom rośnie, dochodzi do głowicy, druk staje w połowie etykiety; dioda; ZA GORĄCA; przerwa ═════
  const STOP = T(1, 'stanęła') + 0.1
  const PELNE = T(1, 'żółto') - 0.02
  const glo = T(2, 'głowica')
  const dru2 = T(2, 'drukarka')
  const NIE = T(3, 'nie') - 0.12 // wejście ujęcia z głowicą od spodu
  const cho = 0.75 // klapa odjeżdża
  const KOM = Z230 ? T(2, 'komunikat') : T(2, 'status') // zbliżenie na ekran / diodę
  const SZ = { az: 36, el: 7, d: 109, cel: [0, 21.4, 0] as V3, fov: 28 }
  const POL = { az: 27, el: 17, d: 40, cel: [1.4, 12.4, 19] as V3, fov: 28 }
  const k1: Kl[] = [
    { t: 0, az: 21, el: 6, d: 114, cel: [0, 21.4, 0], fov: 28 },
    { t: STOP, az: 31, el: 7, d: 109, cel: [0, 21.4, 0], fov: 28 },
    { t: PELNE + 0.1, az: 34, el: 7, d: 107, cel: [0, 21.4, 0], fov: 28 },
    { t: KOM - 0.12, az: -8, el: 4, d: Z230 ? 11.2 : 13, cel: ED, fov: 28 },
    { t: glo - 0.3, az: 1, el: 3, d: Z230 ? 9.9 : 11.4, cel: ED, fov: 28 },
    { t: glo + 0.4, ...SZ },
    { t: dru2 - 0.1, ...SZ, az: 38, d: 107 },
    { t: dru2 + 0.75, ...POL },
    { t: NIE + 0.5, ...POL, az: 20, d: 36 },
  ]
  const K1 = (t: number) => lot(t, k1)
  const w0 = haslo({ tx: H.w, ref: lot(1, k1, { dryf: 0 }), gora: GORA200, szer: 0.72 })
  const w2 = haslo({ tx: 'ZA GORĄCA', ref: lot(glo + 0.9, k1, { dryf: 0 }), gora: GORA200, szer: 0.8 })
  const wyl = (p: V3, t: number) => naEkran(K1(t), p)[1]
  const Y1 = poziom([[-0.6, 1040], [0, 930], [STOP - 0.02, wyl(GLOW, STOP)], [STOP + 0.45, wyl(GLOW, STOP) - 6], [PELNE, -60], [s3 + 0.2, -60], [NIE + 0.4, 330]])
  const V1 = 25
  const E1 = bieg(9, -0.8, STOP, V1)
  const PST = 24.5 * SKOK // przy listwie stoi środek etykiety
  const poza1 = (kol: boolean): Poza => (d, t) => {
    const c = K1(t)
    const stoi = t > STOP
    panel(d, stoi ? GOR : GOTOWA)
    lcd(d, stoi ? OVER : RDY)
    d.etykiety({ posuw: PST - E1 + bieg(t, -0.8, STOP, V1), wystaje: 2.5 * SKOK, druk: 'druk', ugiecie: 0.8 + 0.12 * drga(t, STOP, 5, 6) })
    const dr = k(t, cho, cho + 0.72, IN)
    d.czesci.drzwi.position.x += 74 * dr
    d.czesci.drzwi.position.y -= 4 * dr
    d.czesci.drzwi.visible = dr < 1
    c.cel[1] += 0.22 * drga(t, STOP, 7, 7)
    w0(d, c, 1 - k(t, s2 - 0.3, s2 - 0.18), TUSZ)
    w2(d, c, oknoSlowa(t, glo + 0.34, dru2 - 0.02), TUSZ, { dy: 0.8 - 0.9 * (1 - k(t, glo + 0.34, glo + 0.62, OUT)) })
    return { kadr: c, ust: kol ? zalane(ZOLTE, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: 0, doo: NIE + 0.6, poza: poza1(false) })
  B.ujecie({ od: 0, doo: NIE + 0.6, poza: poza1(true), sc: podTafla(Y1) })
  if (Z230) B.napis('głowica przegrzana', T(2, 'over') + 0.1, glo - 0.2, { y: 70 })
  else B.podpis('STATUS świeci na żółto', L0, T(2, 'żółty') + 0.02, glo - 0.24, 460, -250)
  B.napis('druk stanął w połowie etykiety', dru2 + 0.46, T(3, 'poczekaj') - 0.06)
  B.napis('poczekaj', T(3, 'poczekaj') + 0.02, NIE - 0.08)
  B.dz('druk', 0, 0.5, { dl: STOP })
  B.dz('wysun', cho + 0.3, 0.5)
  B.dz('uderzenie', STOP, 1)
  B.dz('lampka', STOP + 0.04, 0.8)
  B.dz('szum', STOP + 0.7, 0.5)
  B.dz('uderzenie', PELNE - 0.06, 0.8)
  B.dz('szum', s2 + 0.1, 0.4)
  B.dz('lampka', KOM, 0.6)
  B.dz('uderzenie', glo + 0.38, 0.9)
  B.dz('szum', dru2 + 0.3, 0.4)
  B.dz('syk', T(3, 'poczekaj') + 0.1, 0.5)

  // ═════ 3b. Głowica od spodu: gorący pasek stygnie, poziom opada poniżej niej ═════
  const moze = T(3, 'może')
  const ost = T(3, 'ostygnie')
  const SPAD = T(3, 'drukarka') - 0.24
  const k2: Kl[] = [
    { t: NIE - 0.05, az: 25, el: -22, d: 33, cel: [2.6, 17.4, 15.8], fov: 28 },
    { t: moze, az: 8, el: -26, d: 21, cel: [2.6, 16.8, 16], fov: 28 },
    { t: ost, az: -9, el: -24, d: 23, cel: [2.6, 16.5, 16], fov: 28 },
    { t: SPAD + 0.6, az: -20, el: -20, d: 30, cel: [2.6, 17, 15.6], fov: 28 },
  ]
  const Y2 = poziom([[NIE - 0.1, 250], [moze + 0.2, 330], [ost - 0.1, 430], [ost + 0.55, 1140]])
  const poza2 = (kol: boolean): Poza => (d, t) => {
    samaGlowica(d)
    pasek(d, 1 - k(t, ost - 0.2, ost + 0.5, (x) => x))
    const c = lot(t, k2)
    return { kadr: c, ust: { ...(kol ? zalane(ZOLTE) : jasno()), podloga: false, cienR: 12, cienCel: PAS, klucz: [8, 18, 46], niebo: 1.2, otoczenie: 0.55 } }
  }
  const o2 = opada(NIE, 0.44)
  const y2 = podTafla(Y2)
  B.ujecie({ od: NIE, doo: SPAD + 0.6, poza: poza2(false), sc: podTafla(o2, true) })
  // dopóki poprzednie ujęcie nie zeszło, żółta część nowego też jest przycięta do odsłoniętego pasa
  B.ujecie({ od: NIE, doo: SPAD + 0.6, poza: poza2(true), sc: (t) => (t < NIE + 0.45 ? pas(Y2(t), o2(t), fala(o2, t), t) : y2(t)) })
  kreska(B, NIE, o2, 0.44)
  B.napis('nie dotykaj głowicy', T(3, 'dotykaj') - 0.06, moze - 0.1)
  B.napis('może poparzyć', moze - 0.02, ost - 0.24)
  B.napis('głowica stygnie', ost - 0.1, SPAD - 0.02)
  B.dz('szum', NIE + 0.1, 0.4)
  B.dz('lampka', moze, 0.5)
  B.dz('syk', ost - 0.1, 0.6)

  // ═════ 3c–8. Jedno ujęcie: druk rusza sam; ciasno i miękko → wolne miejsce; 40 °C; wolniej; jaśniej; dioda; GOTOWE ═════
  const rus = T(3, 'ruszy')
  const zie3 = T(3, 'sama')
  const dzi = T(4, 'dzieje')
  const zos = T(4, 'zostaw')
  const kaz = T(4, 'każdej')
  const pdk = T(4, 'podkładaj')
  const mie = T(4, 'miękkiego')
  const czt = T(5, 'czterdzieści')
  const zwo = T(6, 'zwolnij')
  const prd = T(6, 'prędkość')
  const zac = T(7, 'zaczernienie')
  const ust7 = T(7, 'ustaw')
  const naj = T(7, 'najniższe')
  const wyr = T(7, 'wyraźny')
  const SPA = lerp(pdk - 0.1, mie, 0.71) // podkładka wysunęła się spod drukarki, drukarka staje na blacie
  const MOC = s8 + 0.5

  // lewa część kadru z ustawieniem (okno sterownika albo panel z ekranem)
  const PODZ = 1200
  const EA = Z230 ? T(6, 'naciśnij') - 0.3 : T(6, 'sterowniku') - 0.3
  const EB = ust7 + 0.1
  const X = (t: number) => PODZ * k(t, EA, EA + 0.5, IOQ) * (1 - k(t, EB, EB + 0.5, IOQ))
  const KOL = (PODZ / 2) / 1920 // środek prawej kolumny względem środka kadru

  const DAL = { az: -4, el: 7, d: 152, cel: [0, 16.4, 0] as V3, fov: 28 }
  const ET = { az: -9, el: 15, d: 46, cel: [2, 9.9, 20] as V3, fov: 28 }
  const k3: Kl[] = [
    { t: SPAD - 0.1, az: 28, el: 14, d: 50, cel: [1.4, 12.6, 17], fov: 28 },
    { t: rus + 0.05, az: 18, el: 9, d: 88, cel: [0.6, 16.4, 6], fov: 28 },
    { t: dzi + 0.55, az: 9, el: 8, d: 122, cel: [0, 16.6, 0], fov: 28 },
    { t: zos, az: 5, el: 8, d: 120, cel: [0, 16.6, 0], fov: 28 },
    { t: mie, az: -6, el: 8, d: 117, cel: [0, 16.2, 0], fov: 28 },
    { t: s5 + 0.35, az: -11, el: 6, d: 112, cel: [0, 16.4, 0], fov: 28 },
    { t: s6 - 0.05, az: -7, el: 5, d: 108, cel: [0, 16.4, 0], fov: 28 },
    { t: zwo, ...ET },
    { t: EA + 0.02, ...ET, az: -4, d: 48 },
    { t: EA + 0.62, ...DAL },
    { t: EB, ...DAL, az: 4, d: 146 },
    { t: EB + 0.6, ...ET, az: 6, el: 20, d: 36, cel: [1.9, 9.6, 21.4] },
    { t: s8 - 0.12, ...ET, az: 0, el: 20, d: 33, cel: [1.9, 9.6, 21.4] },
    { t: MOC - 0.1, az: -5, el: 4, d: Z230 ? 11.4 : 12.4, cel: ED, fov: 28 },
    { t: MOC + 0.06, az: -4, el: 4, d: Z230 ? 11.4 : 12.4, cel: ED, fov: 28 },
    { t: MOC + 0.72, az: 12, el: 6, d: 106, cel: [0, 21.6, 0], fov: 28 },
    { t: s9 + 0.1, az: 6, el: 6, d: 104, cel: [0, 21.6, 0], fov: 28 },
    { t: T(9, 'chłodna') - 0.1, az: 2, el: 5, d: 100, cel: [0, 20.6, 0], fov: 28 },
    { t: (Z230 ? T(9, 'komunikat') : T(9, 'żółta')) + 0.3, az: -6, el: 4, d: Z230 ? 12.4 : 13.4, cel: ED, fov: 28 },
    { t: T(9, 'nie') + 0.3, az: 3, el: 4, d: Z230 ? 10.6 : 11.8, cel: ED, fov: 28 },
  ]
  const bok5 = (t: number) => 0.23 * k(t, s5 - 0.3, s5 + 0.35, IO) * (1 - k(t, s6 - 0.1, zwo, IO))
  const K3 = (t: number) => wBok(lot(t, k3), bok5(t) + KOL * (X(t) / PODZ))
  const w8 = haslo({ tx: 'GOTOWE', ref: lot(s9 - 0.6, k3, { dryf: 0 }), gora: GORA200, szer: 0.72 })

  // ściany: szczelina wokół drukarki
  const SC = (t: number) => k(t, dzi - 0.06, dzi + 0.5, IO) * (1 - k(t, zos + 0.02, kaz + 0.1, IO))
  // skala w pomieszczeniu: 0 °C = 1010 px, 40 °C = 490 px
  const st5 = (v: number) => 1010 - 13 * v
  const C40 = czt + 0.28
  const yGl = (t: number) => naEkran(K3(t), GLOW)[1]
  const GORACE: [number, number] = [dzi + 0.52, kaz + 0.02] // przy ścianach głowica znowu za gorąca
  // kroki prędkości i zaczernienia
  const VK = Z230 ? [0.08, 0.4, 0.72].map((x) => prd + x) : [prd + 0.12]
  const DK = Z230 ? [0, 1, 2, 3].map((i) => zac + 0.02 + i * 0.2) : [0, 1, 2, 3].map((i) => zac - 0.02 + i * 0.22)
  const PALE = naj + 0.16 // o stopień za mało: druk za blady
  const DOBR = wyr - 0.42 // stopień wyżej: druk wyraźny
  const schod = (y0: number, y1: number, K: number[]): Tor => K.flatMap((a, i): Tor => [[a - 0.02, lerp(y0, y1, i / K.length)], [a + 0.16, lerp(y0, y1, (i + 1) / K.length)]])
  const Y3 = poziom([
    [SPAD, 960],
    [dzi, 985],
    [GORACE[0], yGl(GORACE[0])],
    [zos + 0.02, yGl(zos) - 90],
    [kaz + 0.2, 820],
    [pdk, 800],
    [mie + 0.3, 960],
    [s5 + 0.2, st5(18)],
    [C40, st5(40)],
    [s6 - 0.05, st5(40)],
    [zwo - 0.05, 150],
    [zwo + 0.05, 150],
    [EA - 0.1, 330],
    [EA + 0.5, 330],
    ...schod(330, 560, VK),
    ...schod(565, 760, DK),
    [EB, 762],
    [PALE, 770],
    [PALE + 0.2, 900],
    [DOBR - 0.06, 900],
    [DOBR + 0.12, 800],
    [s8 - 0.1, 805],
    [MOC - 0.06, 1140],
  ])
  const STOI: [number, number] = [GORACE[0], kaz + 0.1]
  const dr3 = droga([[rus, 0], [rus + 0.12, 12], [STOI[0] - 0.02, 12], [STOI[0], 0], [STOI[1], 0], [STOI[1] + 0.2, 9], [s6 - 0.2, 9], [s6 + 0.05, 36], [zwo + 0.05, 36], [zwo + 0.6, 17], [VK[0], 17], [VK[VK.length - 1] + 0.2, 6], [EB, 6], [EB + 0.5, 8], [s8 - 0.1, 8], [s8 + 0.1, 0], [MOC + 0.5, 0], [MOC + 0.6, 13], [s9 - 0.1, 13], [s9, 0]])
  /** zaczernienie nadruku: nowe działa od miejsca, które właśnie jest pod głowicą */
  const Q = (t: number) => PST + dr3(t) + 1.75
  const MOCE: [number, number][] = [[-1e5, 1], [Q(DK[0]), 0.94], [Q(DK[3]), 0.86], [Q(PALE - 0.5), 0.4], [Q(PALE + 0.35), 0.82]]
  const zolty9 = Z230 ? T(9, 'komunikat') + 0.06 : T(9, 'żółta') - 0.02
  const goraco3 = (t: number) => (t > GORACE[0] && t < GORACE[1]) || t > zolty9 || t < zie3 - 0.04
  const poza3 = (tryb: 'j' | 'z' | 'g'): Poza => (d, t) => {
    const c = K3(t)
    const zl = goraco3(t)
    panel(d, zl ? GOR : GOTOWA)
    if (Z230) d.lcd(zl ? OVER : lcdMenu(t))
    if (Z230) for (const z of KROKI) if (Math.abs(t - z.t) < 0.5) d.wcisnij(z.kl, wcis(t, z.t))
    if (Z230) d.wcisnij(KL.wDol, Math.max(...KROKI.filter((z) => z.kl === KL.wDol).map((z) => wcis(t, z.t)), trzymaj(t, DK[0], DK[3])))
    d.etykiety({ posuw: PST + dr3(t), wystaje: 2.5 * SKOK, druk: 'druk', ugiecie: 0.8 })
    d.wydruk.gestosc(...MOCE.map(([od, m]) => ({ od, l: m, p: m })))
    // miękka podkładka: drukarka zapada się w nią, potem podkładka wyjeżdża, a drukarka staje na twardym blacie
    const we = k(t, dzi - 0.02, dzi + 0.44, OUT)
    const wy = k(t, pdk - 0.1, mie, IN)
    const siad = 0.5 * drga(t, dzi + 0.44, 2.4, 4)
    const y = t < dzi - 0.02 ? 0 : t < SPA ? 3.7 * k(t, dzi - 0.02, dzi + 0.34, OUT) + (t > dzi + 0.44 ? siad : 0) : 3.7 * (1 - k(t, SPA, SPA + 0.17, IN)) + 0.2 * Math.abs(drga(t, SPA + 0.17, 5, 8))
    d.g.position.y = y
    if (we > 0 && wy < 1) {
      const p = pianka(d)
      p.visible = true
      const zg = 0.84 // ugięta pod ciężarem
      p.scale.set(1.02, zg, 1.02)
      p.position.set(-90 * (1 - we) + 96 * wy, 2.6 * zg - y, 0)
    }
    c.cel[1] += 0.2 * drga(t, SPA + 0.17, 6, 8)
    if (tryb === 'g') w8(d, c, oknoSlowa(t, MOC + 0.66, s9 - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC + 0.66, MOC + 0.92, OUT)) })
    return { kadr: c, ust: tryb === 'z' ? zalane(ZOLTE, cien(c)) : tryb === 'g' ? zalane(ZIEL, cien(c)) : jasno(cien(c)) }
  }
  // menu ZT230: lewy przycisk → SETTINGS → OK → DARKNESS → w prawo PRINT SPEED; potem w lewo DARKNESS
  const przy = Z230 ? T(6, 'przycisk') + 0.02 : 0
  const wej = Z230 ? T(6, 'ustawienia') : 0
  const V6 = ['5.0', '4.0', '3.0']
  const KROKI: { t: number; kl: number; lcd: StanLcd }[] = Z230
    ? [
        { t: przy, kl: KL.lewy, lcd: { menu: 0 } },
        { t: wej, kl: KL.ok, lcd: poz('DARKNESS', '20.0') },
        { t: wej + 0.5, kl: KL.wPrawo, lcd: poz('PRINT SPEED', '6.0') },
        ...VK.map((t, i) => ({ t, kl: KL.wDol as number, lcd: poz('PRINT SPEED', V6[i]) })),
        { t: s7 + 0.42, kl: KL.wLewo, lcd: poz('DARKNESS', '20.0') },
      ]
    : []
  const lcdMenu = (t: number): StanLcd => {
    if (t < EA || t > EB + 0.5) return RDY
    if (t >= DK[0]) return poz('DARKNESS', (20 - Math.min(8, Math.floor(((t - DK[0]) / (DK[3] - DK[0])) * 8))).toFixed(1))
    let s: StanLcd = RDY
    for (const z of KROKI) if (t >= z.t + 0.08) s = z.lcd
    return s
  }

  const o3 = opada(SPAD, 0.46)
  B.ujecie({ od: SPAD, doo: T(9, 'nie') + 0.6, poza: poza3('j'), sc: podTafla(o3, true) })
  const y3 = podTafla(Y3)
  B.ujecie({ od: SPAD, doo: MOC + 0.5, poza: poza3('z'), sc: (t) => (t < SPAD + 0.47 ? pas(Y3(t), o3(t), fala(o3, t), t) : y3(t)) })
  kreska(B, SPAD, o3, 0.46)
  // zieleń z diody; w scenie 9 opada i odsłania to samo ujęcie
  const spadZ = (t: number) => lerp(-40, 1130, k(t, s9 - 0.02, s9 + 0.62, IOQ))
  const zielen = podTafla(spadZ)
  const SRZ = (t: number) => naEkran(K3(t), L0)
  B.ujecie({
    od: MOC,
    doo: s9 + 0.7,
    poza: poza3('g'),
    sc: (t) => {
      const x = clamp01((t - MOC) / 0.42)
      if (x >= 1) return zielen(t)
      const [cx, cy] = SRZ(t)
      const r = 2300 * IOQ(x) + 2
      return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
    },
  })
  B.dz('szum', SPAD + 0.1, 0.4)
  B.dz('lampka', zie3 - 0.04, 0.8)
  B.dz('druk', rus, 0.45, { dl: GORACE[0] - rus })
  B.napis('druk ruszy sam', zie3 - 0.04, s4 - 0.02)

  // ── ściany z dwóch stron
  const szp = (t: number) => {
    const c = K3(t)
    const [x0] = naEkran(c, [-19.5, 12, 0])
    const [x1] = naEkran(c, [19.5, 12, 0])
    const s = SC(t)
    return [lerp(-60, x0, s), lerp(1980, x1, s)]
  }
  B.N.push({
    od: dzi - 0.1,
    doo: kaz + 0.2,
    el: (t) => {
      const [a, b] = szp(t)
      return (
        <>
          <div style={{ position: 'absolute', left: 0, top: 0, width: Math.max(0, a), height: 1080, background: TUSZ }} />
          <div style={{ position: 'absolute', left: b, top: 0, width: Math.max(0, 1920 - b), height: 1080, background: TUSZ }} />
        </>
      )
    },
  })
  // wolne miejsce: strzałki od boków drukarki
  B.N.push({
    od: kaz - 0.2,
    doo: pdk + 0.05,
    el: (t, c) => {
      const u = k(t, kaz - 0.2, kaz + 0.2, OUT)
      const o = 1 - k(t, pdk - 0.12, pdk + 0.02)
      const [a, y] = naEkran(c, [-15, 13, 0])
      const [b] = naEkran(c, [15, 13, 0])
      const L = 330 * u
      const str = (x: number, zn: number) => `M${x} ${y}H${x + zn * L}M${x + zn * (L - 44)} ${y - 44}L${x + zn * L} ${y}L${x + zn * (L - 44)} ${y + 44}`
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: o }} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {u > 0.02 && <path d={str(a - 24, -1) + str(b + 24, 1)} stroke={TUSZ} strokeWidth={18} />}
        </svg>
      )
    },
  })
  B.napis('za ciasno', dzi + 0.4, zos - 0.08)
  B.napis('wolne miejsce z każdej strony', zos + 0.06, T(4, 'nie') - 0.04)
  B.napis('nic miękkiego pod spodem', T(4, 'nie') + 0.04, s5 - 0.12)
  B.dz('wysun', dzi + 0.24, 0.8)
  B.dz('uderzenie', dzi + 0.5, 0.8)
  B.dz('lampka', GORACE[0], 0.8)
  B.dz('wysun', zos + 0.4, 0.6)
  B.dz('lampka', GORACE[1], 0.7)
  B.dz('syk', kaz - 0.1, 0.4)
  B.dz('nasun', pdk + 0.3, 0.6)
  B.dz('uderzenie', SPA + 0.17, 0.8)

  // ── 40 °C: skala przy lewym brzegu, liczba stoi na powierzchni
  B.N.push({
    od: s5 - 0.12,
    doo: s6 + 0.3,
    el: (t) => {
      const o = 1 - k(t, s6 - 0.08, s6 + 0.1)
      const y = Y3(t)
      const v = Math.min(40, Math.round((1010 - y) / 13))
      const we = k(t, s5 + 0.14, s5 + 0.42, OUT)
      return (
        <div style={{ position: 'absolute', inset: 0, opacity: o, color: TUSZ }}>
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            {Array.from({ length: 13 }, (_, i) => (
              <path key={i} d={`M0 ${st5(i * 5)}h${(i % 2 ? 46 : 88) * k(t, s5 - 0.12 + i * 0.02, s5 + 0.1 + i * 0.02, OUT)}`} stroke={TUSZ} strokeWidth={i % 2 ? 6 : 10} />
            ))}
          </svg>
          {[0, 10, 20, 30, 40, 50].map((x) => (
            <div key={x} style={{ position: 'absolute', left: 104, top: st5(x) - 31, fontSize: 50, lineHeight: '62px', fontWeight: x === 40 ? 800 : 600, opacity: k(t, s5 + x * 0.004, s5 + 0.2 + x * 0.004) }}>{x}</div>
          ))}
          <div style={{ position: 'absolute', left: 236, width: 780, top: y - 232 - 18, height: 232, fontSize: 290, lineHeight: '232px', fontWeight: 800, letterSpacing: '-0.045em', whiteSpace: 'nowrap', textAlign: 'center', fontVariantNumeric: 'tabular-nums', opacity: we, transform: `translateY(${60 * (1 - we)}px)` }}>{v} °C</div>
        </div>
      )
    },
  })
  B.napis('najwyżej tyle w pomieszczeniu', T(5, 'najwyżej') - 0.12, s6 - 0.1, { x: 650, y: 48 })
  B.dz('licznik', s5 + 0.4, 0.5)
  B.dz('klik', C40, 1)
  B.dz('uderzenie', C40, 0.5)

  // ── wolniejszy druk
  B.napis('wolniejszy druk', zwo - 0.04, EA + 0.1)
  B.dz('szum', s6 + 0.05, 0.5)
  B.dz('druk', s6, 0.5, { dl: zwo + 0.5 - s6 })
  B.dz('prasa', zwo + 0.3, 0.4)

  // ── lewa część kadru: prawdziwe okno sterownika (ZT220) albo panel z ekranem (ZT230)
  const lewa = (t: number) => (X(t) > 1 ? `M0 0H${X(t).toFixed(1)}V1080H0Z` : 'M0 0Z')
  /** część wjeżdża razem z krawędzią podziału, dlatego jej środek przesuwa się z X */
  const srL = (t: number) => (X(t) - PODZ / 2 - 960) / 1920
  if (Z230) {
    const kP: Kl[] = [
      { t: EA, az: -7, el: 5, d: DP * 0.92, cel: [-8.05, 20.7, 21.3], fov: 28 },
      { t: wej, az: -2, el: 5, d: DP * 0.84, cel: [-8.05, 20.8, 21.3], fov: 28 },
      { t: s7, az: 3, el: 5, d: DP * 0.82, cel: [-8.05, 20.8, 21.3], fov: 28 },
      { t: EB + 0.5, az: 7, el: 5, d: DP * 0.82, cel: [-8.05, 20.8, 21.3], fov: 28 },
    ]
    const pozaP: Poza = (d, t) => {
      panel(d, GOTOWA)
      d.lcd(lcdMenu(t))
      for (const z of KROKI) if (Math.abs(t - z.t) < 0.5) d.wcisnij(z.kl, wcis(t, z.t))
      const dol = Math.max(trzymaj(t, DK[0], DK[3]), ...VK.map((a) => wcis(t, a)))
      d.wcisnij(KL.wDol, dol)
      const c = wBok(lot(t, kP, { dryf: 0.4 }), srL(t))
      return { kadr: c, ust: jasno(cien(c)) }
    }
    B.ujecie({ od: EA, doo: EB + 0.5, poza: pozaP, sc: lewa })
    for (const z of KROKI) {
      B.R.push({ i: z.kl, od: z.t - 0.08, doo: z.t + 0.12, poza: pozaP })
      B.dz('dotyk', z.t, 0.9)
      B.dz('klik', z.t + 0.02, 0.6)
    }
    B.R.push({ i: KL.wDol, od: DK[0], doo: DK[3], poza: pozaP })
    B.dz('dotyk', DK[0], 0.9)
    for (const a of DK) B.dz('klik', a + 0.04, 0.4)
  } else {
    const M = monitorOkien([-46, 0, -4], 0)
    const okno = (t: number) => {
      const n = DK.filter((a) => t >= a).length
      const W = [warstwa('druk-zt220', DRUK)]
      if (n < 4) W.push(warstwa(n ? `druk-z${19 - n}` : 'druk-z19b', DRUK))
      if (t >= VK[0]) W.push(warstwa('druk-p3', DRUK))
      return { warstwy: W }
    }
    const kM: Kl[] = [
      M.kam(EA, 640, 58, { az: 5 }),
      M.kam(EA + 0.75, 690, 46, { az: 2 }),
      M.kam(s7, 674, 44.5, { az: 0 }),
      M.kam(EB + 0.5, 674, 43.5, { az: -2 }),
    ]
    const pozaM: Poza = (d, t) => {
      d.op.pokazMonitor([-46, 0, -4], 0, okno(t))
      const c = wBok(lot(t, kM, { dryf: 0.4 }), srL(t))
      return { kadr: c, ust: jasno({ ...cien(c), cienCel: [-46, 20, 0] }) }
    }
    B.ujecie({ od: EA, doo: EB + 0.5, poza: pozaM, sc: lewa })
    const [PP, PZ] = [M.srodek(DRUK, DRUK.predk), M.srodek(DRUK, DRUK.zacz)]
    B.N.push({ od: T(6, 'zmniejsz') - 0.1, doo: s7 + 0.1, poza: pozaM, el: (t, c) => <Obwod t={t} od={T(6, 'zmniejsz') - 0.1} doo={s7 + 0.1} kadr={c} P={M.rogi(DRUK, DRUK.predk)} kol={ZOLTE} ods={8} /> })
    B.N.push({ od: s7 + 0.3, doo: EB + 0.12, poza: pozaM, el: (t, c) => <Obwod t={t} od={s7 + 0.3} doo={EB + 0.12} kadr={c} P={M.rogi(DRUK, DRUK.zacz)} kol={ZOLTE} ods={8} /> })
    B.N.push({
      od: EA + 0.5,
      doo: EB + 0.12,
      poza: pozaM,
      el: (t, c) => {
        const a: V3 = [PP[0] + 7.5, PP[1] - 5, PP[2]]
        const b: V3 = [PP[0] + 3.7, PP[1] - 0.1, PP[2]]
        const e: V3 = [PZ[0] + 3.7, PZ[1] - 0.1, PZ[2]]
        return <Kursor t={t} od={EA + 0.5} doo={EB + 0.12} kadr={c} p={lerp3(lerp3(a, b, k(t, EA + 0.6, VK[0] - 0.14, IO)), e, k(t, s7 + 0.1, DK[0] - 0.12, IO))} klik={[...VK, ...DK]} />
      },
    })
    B.dz('klik', VK[0], 0.9)
    for (const a of DK) B.dz('klik', a, 0.8)
  }
  B.N.push({ od: EA, doo: EB + 0.5, el: (t) => <div style={{ position: 'absolute', left: X(t) - 5, top: 0, width: 10, height: 1080, background: '#FFFFFF', opacity: X(t) > 8 ? 1 : 0 }} /> })
  B.dz('wysun', EA + 0.24, 0.6)
  B.dz('druk', EA, 0.28, { dl: EB - EA })
  const KN = { x: PODZ + (1920 - PODZ) / 2, y: 74, rozm: 54 }
  B.napis('mniejsza prędkość', VK[0] - 0.16, s7 + 0.1, KN)
  B.napis('niższe zaczernienie', DK[0] - 0.06, EB + 0.02, KN)
  B.dz('wysun', EB + 0.2, 0.5)

  // ── najniższe zaczernienie z wyraźnym drukiem
  B.napis('za blady', PALE + 0.12, DOBR - 0.06)
  B.napis('najniższe z wyraźnym drukiem', DOBR + 0.02, s8 - 0.1)
  B.dz('druk', EB + 0.2, 0.3, { dl: s8 - EB - 0.3 })
  B.dz('klik', PALE, 0.5)
  B.dz('klik', DOBR, 0.9)

  // ── STATUS zielony
  B.dz('szum', s8 + 0.04, 0.4)
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.68, 1)
  B.dz('druk', MOC + 0.5, 0.35, { dl: s9 - MOC - 0.6 })

  // ═════ 9. Głowica chłodna, poziom na dnie, a dioda dalej żółta; czujnik temperatury i kabel ═════
  const chl = T(9, 'chłodna')
  const nie9 = T(9, 'nie')
  const czu = T(9, 'czujnik')
  const kab = T(9, 'kabel')
  const zgl = T(9, 'zgłoś')
  B.napis('głowica jest chłodna', chl - 0.08, zolty9 - 0.02)
  if (Z230) B.napis('komunikat wraca', T(9, 'wraca') - 0.2, nie9 - 0.16, { y: 70 })
  else B.podpis('STATUS dalej żółty', L0, T(9, 'dioda') + 0.02, nie9 - 0.16, 460, -250)
  B.dz('syk', s9 + 0.1, 0.4)
  B.dz('lampka', zolty9, 1)
  const NU = nie9 - 0.1
  const k9: Kl[] = [
    { t: NU, az: 54, el: 14, d: 50, cel: [2, 15.4, 11], fov: 32 },
    { t: czu, az: 42, el: 20, d: 36, cel: [1.6, 15.4, 12], fov: 32 },
    { t: T(9, 'albo') - 0.12, az: 38, el: 22, d: 34, cel: [1.6, 15.2, 12], fov: 32 },
    { t: kab + 0.1, az: 34, el: 46, d: 32, cel: [0.8, 14.8, 8], fov: 32 },
    { t: zgl + 0.4, az: 26, el: 50, d: 30, cel: [0.6, 14.8, 7.4], fov: 32 },
  ]
  const luz = (t: number) => 0.8 * k(t, kab - 0.1, kab + 0.3, IO)
  const poza9: Poza = (d, t) => {
    bezObudowy(d)
    for (const g of [d.rolka, d.wieszak, d.kalka, d.prowadnica]) g.visible = false
    d.etykiety({ wystaje: -99 })
    d.tasma.g.visible = d.wydruk.g.visible = false
    d.op.kabelGl(0.9 * k(t, kab - 0.1, kab + 0.3, IO), luz(t))
    const c = lot(t, k9)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  const o9 = (t: number) => lerp(1130, -40, k(t, NU, NU + 0.46, IOQ))
  B.ujecie({ od: NU, poza: poza9, sc: podTafla(o9) })
  kreska(B, NU, o9, 0.46)
  B.podpis('czujnik temperatury w głowicy', [3.9, 13.0, 17.6], czu - 0.06, kab - 0.34, 330, -250, { poza: poza9 })
  B.podpis('kabel głowicy', (t) => [1.2, 15.4 - luz(t), 4.8], kab - 0.22, zgl - 0.18, 430, -150, { poza: poza9 })
  B.dz('szum', NU + 0.1, 0.45)
  B.dz('klik', czu, 0.6)
  B.dz('wtyczka', kab + 0.1, 0.7)

  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: [1.2, 14.8, 4.8] })
  return q
}
/** żółty pas między powierzchnią nowego ujęcia (y) a opadającą krawędzią przejścia (g) */
const pas = (y: number, g: number, a: number, t: number) => (g <= y ? 'M0 0Z' : `M${brzeg(g, a, t)}V${y.toFixed(1)}H0Z`)

export const Zt220PrzegrzanaGlowica = utworzFilm('ZT220', film, ['druk-zt220', 'druk-z19b', 'druk-z18', 'druk-z17', 'druk-z16', 'druk-p3'])
export const Zt230PrzegrzanaGlowica = utworzFilm('ZT230', film)
