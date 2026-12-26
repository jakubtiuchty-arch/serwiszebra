import React from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, OUT, TUSZ, clamp01, impuls, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import type { StanWysw } from './ekrany'
import type { DrukarkaFilm } from './film'
import { MON_POZ, Przewod, gniazdoPC, srUSB, stanowisko, strumien, swiatloSz, zasWLewo } from './kable'
import { Blysk, Kalendarz, KlodkaHaslo, Kursor, Obwod, Opcje } from './kableNakladki'
import { KREATOR, ZSU, monitorOkien, warstwa } from './okna'
import { ZIEL, ZOLTE, haslo, kl, oknoSlowa, scenaKoncowa, stan, swiatlo, utworzFilm, wcis, zalane, type Budowa, type Koniec, type Ujecie } from './Zestaw'

// Drukarka nie łączy się z Wi-Fi (ZD620d, ZD620t, ZD621d, ZD621t).
// Motyw: łuki znaku Wi-Fi. Od routera idą fale: grube w środku, słabsze za przeszkodą. Każdy etap łączenia zaczyna się przy piątej diodzie,
// a jej kolor rozchodzi się łukami po całym kadrze. Nazwa sieci, hasło i zabezpieczenia to trzy łuki nad drukarką, a znak Wi-Fi nad nią
// jest pełny, pusty (Wi-Fi to opcja) albo rozsypany (uszkodzona karta).
// Zrzuty prawdziwych programów: docs/youtube/zd220-okna (Zebra Setup Utilities i jego kreator sieci).

const BIEL = '#FFFFFF'
const NIEB = '#1E9BFF'
const SZARY = '#62727D'
const NIC = 'M0 0Z'

// ───────────────────────── fale w przestrzeni ─────────────────────────

const RT: V3 = [-62, 0, -34] // router
const MUR: V3 = [-31, 0, -38] // przeszkoda między routerem a drukarką
const ANT_Y = 8 // środek łuków nad blatem
const PX = -34 // o tyle drukarka podjeżdża w stronę routera
const N_LUK = 56

class Fale {
  private L: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = []
  private n = 0
  mur: THREE.Mesh
  kropka: THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>
  constructor(d: DrukarkaFilm) {
    for (let q = 0; q < 14; q++) {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N_LUK + 1) * 6), 3))
      const I: number[] = []
      for (let i = 0; i < N_LUK; i++) I.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2)
      g.setIndex(I)
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }))
      m.frustumCulled = false
      m.renderOrder = -6 // wielkie słowo rysuje się po falach, więc żadna fala nie przecina liter
      d.g.add(m)
      this.L.push(m)
    }
    this.kropka = new THREE.Mesh(new THREE.CircleGeometry(1.25, 40), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }))
    this.kropka.renderOrder = -6
    d.g.add(this.kropka)
    this.mur = new THREE.Mesh(new RoundedBoxGeometry(5, 23, 25, 4, 0.5), new THREE.MeshPhysicalMaterial({ color: '#DDE3E7', roughness: 0.8 }))
    this.mur.castShadow = this.mur.receiveShadow = true
    d.g.add(this.mur)
    this.ukryj()
  }
  ukryj() {
    this.n = 0
    this.L.forEach((m) => (m.visible = false))
    this.mur.visible = this.kropka.visible = false
  }
  /** łuk o promieniu R i grubości W w środku; kier = kierunek w płaszczyźnie xy (rad), fi = połowa rozwarcia (rad) */
  luk(s: V3, kier: number, R: number, W: number, fi: number, kol: string, moc = 1) {
    if (W < 0.05 || moc < 0.01 || R < 0.5) return
    const m = this.L[this.n++]
    if (!m) return
    const P = m.geometry.attributes.position as THREE.BufferAttribute
    for (let i = 0; i <= N_LUK; i++) {
      const x = (i / N_LUK) * 2 - 1
      const a = kier + x * fi
      const w = W * Math.cos((x * Math.PI) / 2) ** 0.62
      P.setXYZ(2 * i, s[0] + (R + w / 2) * Math.cos(a), s[1] + (R + w / 2) * Math.sin(a), s[2])
      P.setXYZ(2 * i + 1, s[0] + (R - w / 2) * Math.cos(a), s[1] + (R - w / 2) * Math.sin(a), s[2])
    }
    P.needsUpdate = true
    m.material.color.set(kol)
    m.material.opacity = moc
    m.visible = true
  }
  /** znak Wi-Fi nad drukarką: kropka i trzy łuki; moc i uk (cm w dół, obrót) dla każdego łuku osobno, od środka */
  znak(p: V3, kol: string, moc: [number, number, number], o: { kropka?: number; spad?: [number, number, number]; roz?: number } = {}) {
    const { kropka = 1, spad = [0, 0, 0], roz = 1 } = o
    if (kropka > 0.01) {
      this.kropka.position.set(...p)
      this.kropka.material.color.set(kol)
      this.kropka.material.opacity = kropka
      this.kropka.visible = true
    }
    ;[4, 7.6, 11.2].forEach((R, i) => this.luk([p[0], p[1] - spad[i], p[2]], Math.PI / 2 + 0.05 * spad[i] * (i % 2 ? 1 : -1), R * roz, 2.3, 0.82, kol, moc[i]))
  }
}
type Moje = { f: Fale; usb: Przewod }
const WL = new WeakMap<DrukarkaFilm, Moje>()
const moje = (d: DrukarkaFilm): Moje => {
  let m = WL.get(d)
  if (!m) {
    const f = new Fale(d)
    d.poZeruj.push(() => f.ukryj())
    WL.set(d, (m = { f, usb: new Przewod(d, 'usb', '#2B3138') }))
  }
  return m
}

// ───────────────────────── przejście: kolor rozchodzi się łukami ─────────────────────────

/** odcinek pierścienia zwężony na końcach (px); kat w radianach, 0 = w prawo, dodatni = w górę */
const polksiezyc = (x: number, y: number, R: number, W: number, kat: number, fi: number) => {
  const n = 40
  const A: string[] = []
  const B: string[] = []
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1
    const a = kat + u * fi
    const w = W * Math.cos((u * Math.PI) / 2) ** 0.62
    A.push(`${(x + (R + w / 2) * Math.cos(a)).toFixed(1)} ${(y - (R + w / 2) * Math.sin(a)).toFixed(1)}`)
    B.push(`${(x + (R - w / 2) * Math.cos(a)).toFixed(1)} ${(y - (R - w / 2) * Math.sin(a)).toFixed(1)}`)
  }
  return `M${A.join('L')}L${B.reverse().join('L')}Z`
}
/** Nowa scena wchodzi falą od punktu p (w kadrze sceny pod spodem): najpierw dwa łuki, za nimi cały kolor. Łuki biegną w stronę większej części kadru. */
const fala = (a: number, p: V3 | [number, number], kadr: (t: number) => Kadr, dl = 0.62): NonNullable<Ujecie['sc']> => (t) => {
  if (t >= a + dl) return null
  if (t < a) return NIC
  const [X, Y] = p.length === 2 ? p : naEkran(kadr(t), p)
  const [x, y] = [Math.max(-260, Math.min(2180, X)), Math.max(-260, Math.min(1340, Y))]
  const Rm = Math.max(...[0, 1920].flatMap((q) => [0, 1080].map((r) => Math.hypot(q - x, r - y))))
  const R = Rm * 1.5 * k((t - a) / dl, 0, 1, (v) => v ** 1.25)
  const kat = Math.atan2(y - 480, 960 - x)
  const pel = R * 0.7
  let D = pel > 1 ? `M${(x - pel).toFixed(1)} ${y.toFixed(1)}a${pel.toFixed(1)} ${pel.toFixed(1)} 0 1 1 ${(2 * pel).toFixed(1)} 0a${pel.toFixed(1)} ${pel.toFixed(1)} 0 1 1 ${(-2 * pel).toFixed(1)} 0Z` : ''
  if (R > 20) D += polksiezyc(x, y, R * 0.82, R * 0.1, kat, 0.95) + polksiezyc(x, y, R * 0.965, R * 0.07, kat, 0.8)
  return D || NIC
}

// ───────────────────────── łuki z tekstem nad drukarką ─────────────────────────

type Kawalek = { tx: string; kol?: string; w?: number }
/** o ile szerszy jest napis z ostatnią literą b niż z literą a (px przy rozmiarze rozm) */
let miara: CanvasRenderingContext2D | null = null
const roznica = (poczatek: string, a: string, b: string, rozm: number) => {
  miara ??= document.createElement('canvas').getContext('2d')
  if (!miara) return 0
  miara.font = `800 ${rozm}px ${FONT}`
  return miara.measureText(poczatek + b).width - miara.measureText(poczatek + a).width
}
/** łuk znaku Wi-Fi z tekstem; u = 0..1 wejście (łuk wychodzi z drukarki), wy = 0..1 zejście */
const Pasmo: React.FC<{ id: string; R: number; T: Kawalek[]; u: number; wy?: number; cx?: number; cy?: number; W?: number; fi?: number; rozm?: number; zam?: { na: Kawalek; u: number } }> = ({ id, R, T, u, zam, wy = 0, cx = 960, cy = 1330, W = 138, fi = 0.62, rozm = 92 }) => {
  if (u <= 0.002 || wy >= 0.998) return null
  const r = lerp(R - 120, R, u) + 40 * wy
  const n = 60
  const A: string[] = []
  const B: string[] = []
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * 2 - 1
    const a = Math.PI / 2 - x * fi
    // prawie stała grubość, końce schodzą w szpic
    const w = W * (1 - Math.abs(x) ** 7) ** 0.7
    A.push(`${(cx + (r + w / 2) * Math.cos(a)).toFixed(1)} ${(cy - (r + w / 2) * Math.sin(a)).toFixed(1)}`)
    B.push(`${(cx + (r - w / 2) * Math.cos(a)).toFixed(1)} ${(cy - (r - w / 2) * Math.sin(a)).toFixed(1)}`)
  }
  const rb = r - rozm * 0.35
  const q = (s: number) => `${(cx + rb * Math.cos(Math.PI / 2 - s * fi)).toFixed(1)} ${(cy - rb * Math.sin(Math.PI / 2 - s * fi)).toFixed(1)}`
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: clamp01(u * 2.5) * (1 - wy) ** 2 }}>
      <path d={`M${A.join('L')}L${B.reverse().join('L')}Z`} fill={BIEL} />
      <defs>
        <path id={id} d={`M${q(-1)}A${rb.toFixed(1)} ${rb.toFixed(1)} 0 0 1 ${q(1)}`} />
      </defs>
      <text fontFamily={FONT} fontSize={rozm} fontWeight={800} letterSpacing="-0.01em" textAnchor="middle" fill={TUSZ} opacity={k(u, 0.62, 0.92)}>
        <textPath href={`#${id}`} startOffset="50%">
          {T.map((z, i) => (
            <tspan key={i} fill={z.kol ?? TUSZ} fillOpacity={zam && i === T.length - 1 ? 1 - zam.u : 1} fontWeight={z.w ?? 800} style={{ whiteSpace: 'pre' }}>{z.tx}</tspan>
          ))}
        </textPath>
      </text>
      {/* ostatnia litera przechodzi w inną, a reszta napisu stoi w miejscu */}
      {zam && zam.u > 0 && (
        <text fontFamily={FONT} fontSize={rozm} fontWeight={800} letterSpacing="-0.01em" textAnchor="middle">
          <textPath href={`#${id}`} startOffset={rb * fi + roznica(T[T.length - 2].tx, T[T.length - 1].tx, zam.na.tx, rozm) / 2}>
            {[...T.slice(0, -1), zam.na].map((z, i) => (
              <tspan key={i} fill={z.kol ?? TUSZ} fillOpacity={i === T.length - 1 ? zam.u : 0} fontWeight={z.w ?? 800} style={{ whiteSpace: 'pre' }}>{z.tx}</tspan>
            ))}
          </textPath>
        </text>
      )}
    </svg>
  )
}

/** przycisk „Configure Printer Connectivity” w oknie Zebra Setup Utilities (piksele okna) */
const LACZNOSC = [240, 1512, 1100, 1590] as const

const wifi = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K } = H
  const KOD = H.z620 ? 'zd620' : 'zd621'
  const SIEC = H.LEDY.network
  const [s2, s3, s4, s5, s6, s7, s8, s9, s10] = [2, 3, 4, 5, 6, 7, 8, 9, 10].map(S)
  /** „w górę panelu” w świecie (y, z) */
  const EL = ((K.panel.el + 7) * Math.PI) / 180
  const naPan = (p: V3, x: number, v: number): V3 => [p[0] + x, p[1] + v * Math.cos(EL), p[2] - v * Math.sin(EL)]
  /** rząd diod: piąta (sieć) po prawej, pozostałe cztery też w kadrze */
  const RZAD: V3 = [lerp(H.LEDY.data[0], SIEC[0], H.z620 ? 0.42 : 0.3), K.diody.cel[1], K.diody.cel[2] - (H.z620 ? 0.4 : 0.3)]
  const naDiody = (t: number, dm: number, o: { x?: number; az?: number } = {}): Kl => kl(t, K.diody, { az: o.az ?? -2, dm: dm * (H.z620 ? 1 : 0.76), cel: [RZAD[0] + (o.x ?? 0), RZAD[1], RZAD[2]] })
  const podpisD = (tx: string, od: number, doo: number) => B.podpis(tx, SIEC, od, doo, -70, -250)
  const bly = (a: number, kol: string) => B.N.push({ od: a, doo: a + 0.5, el: (t, c) => <Blysk t={t} a={a} kadr={c} p={SIEC} kol={kol} r={170} dl={0.46} /> })
  const papier = (d: DrukarkaFilm) => {
    d.barwiaca({})
    d.etykiety({ wystaje: 0.5, druk: 'puste' })
  }
  /** zbliżenie rzędu diod; siec = piąta dioda */
  const diody = (od: number, kam: Kl[], siec: (t: number) => { siec?: 'r' | 'y' | 'g' | 'r~' | 'y~' | 'g~' | null; faza?: number }, krag?: Ujecie['krag']) => {
    B.ujecie({
      od,
      krag,
      poza: (d, t) => {
        const c = lot(t, kam)
        stan(d, H, 'gotowa', t, siec(t))
        papier(d)
        return { kadr: c, ust: swiatlo(c) }
      },
    })
    return (t: number) => lot(t, kam)
  }

  // ───── szeroki plan: router, przeszkoda, drukarka (wszystko liczone w układzie drukarki; dx = o ile podjechała) ─────
  const V = 58 // cm/s
  const CO = 0.55 // co ile sekund nowa fala
  /** połowa rozwarcia łuku: bliski jest pełny, daleki ma stałą wysokość, więc wierzchołek nie dochodzi do wielkiego słowa */
  const rozwarcie = (R: number) => Math.min(0.95, Math.asin(Math.min(1, 14.5 / R)))
  const odRoutera = (d: DrukarkaFilm, t: number, dx: number, kol: string, o: { od?: number; zasieg?: number; mur?: number; W?: number } = {}) => {
    const { od = -4, zasieg = 78, mur = 0.5, W = 4.8 } = o
    const { f } = moje(d)
    const s: V3 = [RT[0] - dx, ANT_Y, RT[2]]
    const Rm = MUR[0] - RT[0]
    const n0 = Math.floor((t - od) / CO)
    for (let i = n0; i >= 0 && i > n0 - 4; i--) {
      const R = 5 + V * (t - od - i * CO)
      if (R > zasieg) continue
      const os = 1 - (1 - mur) * k(R, Rm - 2, Rm + 4, (v) => v)
      f.luk(s, 0.06, R, W * (1 - 0.4 * (R / 78)) * os * (1 - k(R, zasieg - 11, zasieg, (v) => v)) * k(R, 5, 12, (v) => v), rozwarcie(R), kol)
    }
  }
  /** fale od drukarki w stronę routera: szukanie sieci albo logowanie */
  const odDrukarki = (d: DrukarkaFilm, t: number, kol: string, o: { od: number; doo: number; zasieg: number; W?: number }) => {
    for (let i = 0; i < 6; i++) {
      const t0 = o.od + i * CO
      if (t0 > o.doo || t < t0) continue
      const R = 9 + V * (t - t0)
      if (R > o.zasieg) continue
      moje(d).f.luk([0, 9, RT[2]], Math.PI - 0.06, R, (o.W ?? 4.4) * (1 - 0.35 * (R / 60)) * (1 - k(R, o.zasieg - 9, o.zasieg, (v) => v)) * k(R, 8, 15, (v) => v), rozwarcie(R), kol)
    }
  }
  const otoczenie = (d: DrukarkaFilm, dx = 0, mur = true) => {
    papier(d)
    d.dod.pokazRouter([RT[0] - dx, 0, RT[2]], 0.5, 1)
    const { f } = moje(d)
    f.mur.visible = mur
    f.mur.position.set(MUR[0] - dx, 11.5, MUR[2])
  }
  /** światło szerokiego planu: cień obejmuje router, przeszkodę i drukarkę */
  const SZ = (dx = 0) => ({ cienR: 62, cienCel: [-28 - dx, 10, -14] as V3 })
  const szer = (t: number, o: Partial<Kl> = {}): Kl => ({ t, az: -2, el: 8, d: 132, cel: [-26, 20.5, -12], fov: 26, ...o })
  /** kamera w świecie → w układzie drukarki, która przejechała o dx */
  const zPrzejazdem = (c: Kadr, dx: number): Kadr => ({ ...c, poz: [c.poz[0] - dx, c.poz[1], c.poz[2]], cel: [c.cel[0] - dx, c.cel[1], c.cel[2]] })
  const GORA = 27.5 // nad przeszkodą i nad wierzchołkami fal
  const slowo = (tx: string, ref: Kl[], t: number, w = 0.8) => haslo({ tx, ref: lot(t, ref, { dryf: 0 }), szer: w, maxH: 14, gora: GORA })
  const wzlot = (t: number, a: number) => ({ dy: -1 * (1 - k(t, a, a + 0.26, OUT)) })

  // ═════ 1. Nazwa modelu od pierwszej klatki; fale od routera gasną na przeszkodzie i nie dochodzą do drukarki: BRAK WI-FI ═════
  const ZAL = T(1, 'nie') - 0.04
  const k1: Kl[] = [szer(0, { az: -7, d: 139 }), szer(ZAL + 0.5, { az: 1, d: 127, cel: [-26, 20, -12] })]
  const nazwa = haslo({ tx: H.w, ref: lot(ZAL + 0.4, k1, { dryf: 0 }), szer: 0.8, maxH: 17, gora: GORA })
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      const c = lot(t, k1)
      stan(d, H, 'gotowa', t)
      otoczenie(d)
      odRoutera(d, t, 0, TUSZ, { od: -0.5, zasieg: 50, mur: 0.42 })
      nazwa(d, c, 1, TUSZ, { sk: lerp(0.94, 1, k(t, 0, 0.16, OUT)) })
      return { kadr: c, ust: swiatlo(c, SZ()) }
    },
  })
  const k1w: Kl[] = [
    kl(ZAL - 0.1, K.przod, { az: -13, el: 9, dm: 1.52, cel: [0, H.YG * 0.7, 0] }),
    kl(s2 + 0.3, K.przod, { az: -7, el: 9, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
  ]
  const sl1 = haslo({ tx: 'BRAK WI-FI', ref: lot(s2 - 0.3, k1w, { dryf: 0 }), szer: 0.8 })
  B.ujecie({
    od: ZAL,
    sc: fala(ZAL, H.WYL, (t) => lot(t, k1), 0.5),
    poza: (d, t) => {
      const c = lot(t, k1w)
      stan(d, H, 'gotowa', t)
      papier(d)
      sl1(d, c, oknoSlowa(t, ZAL + 0.18, s2 + 0.1), BIEL, wzlot(t, ZAL + 0.18))
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.dz('uderzenie', 0.06, 0.8)
  for (const a of [0.55, 1.1, 1.65, 2.2]) B.dz('powietrze', a, 0.35)
  B.dz('uderzenie', ZAL + 0.22, 1)

  // ═════ 2. Piąta dioda i trzy etapy łączenia: trzy łuki ═════
  const pia = T(2, 'piątą') - 0.04
  const ET = [T(2, 'pokazuje') + 0.14, T(2, 'którym') - 0.02, T(2, 'etapie') - 0.04]
  const UTK = T(2, 'utknęła') - 0.04
  const LK = (t: number, dm: number, o: { az?: number } = {}): Kl => {
    // piąta dioda stoi z lewej na dole, miejsce na łuki jest po prawej i u góry
    const d = K.diody.d * dm
    const cm = 1080 / (2 * d * Math.tan((13 * Math.PI) / 180))
    return kl(t, K.diody, { az: o.az ?? -2, dm, cel: naPan(SIEC, 400 / cm, 235 / cm) })
  }
  const k2: Kl[] = [naDiody(s2 - 0.05, 1.5, { x: -0.5 }), naDiody(pia - 0.1, 1.22, { x: -0.1 }), LK(ET[0] + 0.1, 1.2), LK(s3 + 0.3, 1.1, { az: 1 })]
  const kam2 = diody(s2, k2, (t) => ({ siec: t < ET[0] ? null : t < ET[1] ? 'r' : t < ET[2] ? 'y' : t < UTK ? 'g' : 'r~', faza: UTK }), { p: SIEC, dl: 0.36 })
  bly(pia + 0.02, BIEL)
  B.podpis('piąta dioda: sieć', SIEC, pia + 0.06, ET[0] - 0.06, 120, -260)
  const GAUGE = [[310, CZERW], [480, ZOLTE], [650, ZIEL]] as const
  B.N.push({
    od: ET[0] - 0.1,
    doo: s3 + 0.02,
    el: (t) => {
      const [x, y] = naEkran(kam2(t), SIEC)
      return (
        <>
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            {GAUGE.map(([R, kol], i) => {
              const u = k(t, ET[i], ET[i] + 0.3, SPR)
              if (u < 0.01) return null
              const zg = i ? 0.68 * k(t, UTK, UTK + 0.24) : 0
              return <path key={i} d={polksiezyc(x, y, lerp(R - 150, R, u), 124 * Math.min(1, u), 0.7, 0.74)} fill={kol} opacity={clamp01(u * 2) * (1 - zg)} />
            })}
          </svg>
          {GAUGE.map(([R], i) => {
            const u = k(t, ET[i] + 0.08, ET[i] + 0.32, SPR)
            const zg = i ? 0.5 * k(t, UTK, UTK + 0.24) : 0
            return u < 0.02 ? null : (
              <div key={i} style={{ position: 'absolute', left: x + R * Math.cos(0.7), top: y - R * Math.sin(0.7), transform: `translate(-50%,-50%) scale(${u * (i ? 1 : 1 + 0.16 * k(t, UTK, UTK + 0.14, OUT) * (1 - k(t, UTK + 0.14, UTK + 0.4)))})`, fontSize: 100, fontWeight: 800, lineHeight: 1, color: i === 1 ? TUSZ : BIEL, opacity: 1 - zg }}>{i + 1}</div>
            )
          })}
        </>
      )
    },
  })
  B.napis('trzy etapy łączenia', ET[0], UTK - 0.06, { x: 1500 })
  B.napis('utknęła na jednym', UTK + 0.02, s3 - 0.02, { x: 1500 })
  B.dz('szum', s2, 0.4)
  B.dz('dotyk', pia + 0.04, 0.8)
  ET.forEach((t) => B.dz('dotyk', t + 0.06, 0.9))
  B.dz('uderzenie', UTK, 0.6)

  // ═════ 3. Dioda nie świeci wcale: Wi-Fi to opcja; znak nad drukarką jest pusty ═════
  const TWO = T(3, 'twoja') - 0.08
  const PUS = T(3, 'nie', 2) - 0.02
  const OPC = T(3, 'opcja')
  const NMA = T(3, 'nie', 3) - 0.02
  diody(s3, [naDiody(s3 - 0.05, 1.3), naDiody(TWO + 0.3, 1.0, { x: 0.1 })], () => ({}), { p: SIEC, dl: 0.34 })
  B.napis('dioda nie świeci', T(3, 'nie') - 0.02, TWO - 0.04)
  podpisD('piąta dioda', T(3, 'świeci'), TWO - 0.04)
  const ZNK: V3 = [0, H.YG + 3.4, -6]
  const naZnak = (t: number, az: number, dm: number): Kl => kl(t, K.przod, { az, el: 7, dm: dm * 1.07, cel: [0, H.YG * 0.5 + 10.6, 0] })
  const k3: Kl[] = [naZnak(TWO - 0.05, -14, 1.62), naZnak(NMA, 4, 1.56), naZnak(s4 + 0.3, 12, 1.5)]
  B.ujecie({
    od: TWO,
    krag: { p: SIEC, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k3)
      stan(d, H, 'gotowa', t)
      papier(d)
      const { f } = moje(d)
      const m = [0, 1, 2].map((i) => {
        const g = 1 - k(t, PUS + (2 - i) * 0.13, PUS + (2 - i) * 0.13 + 0.16)
        const w = k(t, OPC + i * 0.09, OPC + i * 0.09 + 0.14)
        const z = 1 - k(t, NMA + (2 - i) * 0.13, NMA + (2 - i) * 0.13 + 0.16)
        return t < OPC ? g : w * z
      }) as [number, number, number]
      // pod spodem zostaje blady ślad znaku: miejsce na opcję
      f.znak(ZNK, '#C6D0D7', [1, 1, 1])
      ;[4, 7.6, 11.2].forEach((R, i) => f.luk([ZNK[0], ZNK[1], ZNK[2] + 0.05], Math.PI / 2, R, 2.3, 0.82, TUSZ, m[i]))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('Wi-Fi to opcja', T(3, 'to') - 0.04, s4 - 0.02, { y: 48 })
  B.dz('szum', s3, 0.3)
  B.dz('szum', TWO, 0.4)
  for (const i of [0, 1, 2]) B.dz('dotyk', PUS + i * 0.13 + 0.04, 0.6)
  B.dz('lampka', OPC + 0.1, 0.6)
  for (const i of [0, 1, 2]) B.dz('dotyk', NMA + i * 0.13 + 0.04, 0.5)

  // ═════ 4. Miga na czerwono: szuka sieci; nazwa sieci co do litery ═════
  const F4 = T(4, 'szuka') - 0.32
  const C4 = T(4, 'nazwa') - 0.14
  // łuki z tekstem dopiero, gdy koło zakryło wielkie słowo
  const PA4 = [C4 + 0.3, T(4, 'sieci', 2) + 0.16]
  const LIT = T(4, 'litery') + 0.18 // litera poprawiona
  const kam4 = diody(s4, [naDiody(s4 - 0.05, 1.25, { x: -0.1 }), naDiody(F4 + 0.5, 1.0, { x: 0.1 })], () => ({ siec: 'r~', faza: s4 + 0.12 }), { p: ZNK, dl: 0.34 })
  podpisD('miga na czerwono', T(4, 'miga') - 0.02, F4 - 0.04)
  const k4: Kl[] = [szer(F4 - 0.05, { az: -3 }), szer(C4 + 0.4, { az: 2, d: 127 })]
  const sl4 = slowo('SZUKA SIECI', k4, C4)
  B.ujecie({
    od: F4,
    sc: fala(F4, SIEC, kam4),
    poza: (d, t) => {
      const c = lot(t, k4)
      stan(d, H, 'gotowa', t, { siec: 'r~', faza: s4 + 0.12 })
      otoczenie(d)
      odDrukarki(d, t, BIEL, { od: F4 + 0.05, doo: C4 + 0.3, zasieg: 34 })
      sl4(d, c, oknoSlowa(t, F4 + 0.24, C4 + 0.2), BIEL, wzlot(t, F4 + 0.24))
      return { kadr: c, ust: zalane(CZERW, c, SZ()) }
    },
  })
  /** drukarka na dole kadru, nad nią miejsce na łuki z tekstem */
  const DOL = (t: number, o: Partial<Kl> = {}): Kl => ({ t, az: 0, el: 6, d: 96 * H.F, cel: [0, H.YG * 1.16, 0], fov: 26, ...o })
  const naLuki = (od: number, doo: number, kol: string, siec: 'r~' | 'y~', faza: number, p: V3) => {
    const kk = [DOL(od - 0.05, { az: -5 }), DOL(doo + 0.3, { az: 4, d: 92 * H.F })]
    B.ujecie({
      od,
      krag: { p, dl: 0.36 },
      poza: (d, t) => {
        const c = lot(t, kk)
        stan(d, H, 'gotowa', t, { siec, faza })
        papier(d)
        return { kadr: c, ust: zalane(kol, c) }
      },
    })
  }
  naLuki(C4, s5, CZERW, 'r~', s4 + 0.12, [0, H.YG * 0.6, 0])
  const NAZWA = 'Magazyn-'
  B.N.push({
    od: PA4[0],
    doo: s5 + 0.08,
    el: (t) => {
      const wy = k(t, s5 - 0.18, s5 + 0.06, IN)
      const zle = t > T(4, 'co')
      return (
        <>
          <Pasmo id="w4a" cy={1290} R={1010} u={k(t, PA4[0], PA4[0] + 0.42, OUT)} wy={wy} T={[{ tx: 'router  ', kol: SZARY, w: 550 }, { tx: NAZWA }, { tx: 'A' }]} />
          <Pasmo id="w4b" cy={1290} fi={0.74} rozm={86} R={826} u={k(t, PA4[1], PA4[1] + 0.42, OUT)} wy={wy} T={[{ tx: 'drukarka  ', kol: SZARY, w: 550 }, { tx: NAZWA }, { tx: 'a', kol: zle ? CZERW : TUSZ }]} zam={{ na: { tx: 'A', kol: ZIEL }, u: k(t, LIT - 0.04, LIT + 0.12) }} />
        </>
      )
    },
  })
  B.napis('nazwa sieci', PA4[0] + 0.02, T(4, 'zgadzać') - 0.04)
  B.napis('zgodna co do litery', T(4, 'zgadzać') + 0.04, s5 - 0.1)
  B.dz('szum', s4, 0.3)
  B.dz('lampka', s4 + 0.14, 0.6)
  B.dz('lampka', s4 + 1.12, 0.5)
  B.dz('uderzenie', F4 + 0.26, 1)
  B.dz('powietrze', F4 + 0.4, 0.5)
  B.dz('wysun', PA4[0] + 0.12, 0.6)
  B.dz('wysun', PA4[1] + 0.12, 0.6)
  B.dz('klik', LIT, 1)

  // ═════ 5. Miga na żółto: sieć znaleziona, brak logowania; hasło i rodzaj zabezpieczeń ═════
  const F5 = T(5, 'znalazła') - 0.1
  const NIL = T(5, 'nie') - 0.06
  const C5 = T(5, 'sprawdź') - 0.12
  const PA5 = [C5 + 0.3, T(5, 'hasło') - 0.06, T(5, 'rodzaj') - 0.02]
  const kam5 = diody(s5, [naDiody(s5 - 0.05, 1.25, { x: -0.1 }), naDiody(F5 + 0.5, 1.0, { x: 0.1 })], () => ({ siec: 'y~', faza: s5 + 0.06 }), { p: SIEC, dl: 0.34 })
  podpisD('miga na żółto', T(5, 'miga') - 0.02, F5 - 0.04)
  const k5: Kl[] = [szer(F5 - 0.05, { az: 3 }), szer(C5 + 0.4, { az: -3, d: 126 })]
  const sl5 = slowo('BRAK LOGOWANIA', k5, C5, 0.86)
  B.ujecie({
    od: F5,
    sc: fala(F5, SIEC, kam5),
    poza: (d, t) => {
      const c = lot(t, k5)
      stan(d, H, 'gotowa', t, { siec: 'y~', faza: s5 + 0.06 })
      otoczenie(d)
      if (t < NIL + 0.7) odRoutera(d, t, 0, TUSZ, { od: F5 - 0.9, mur: 0.8, zasieg: 56 })
      odDrukarki(d, t, CZERW, { od: NIL, doo: C5 + 0.2, zasieg: 34 })
      sl5(d, c, oknoSlowa(t, NIL + 0.02, C5 + 0.2), TUSZ, wzlot(t, NIL + 0.02))
      return { kadr: c, ust: zalane(ZOLTE, c, SZ()) }
    },
  })
  B.napis('sieć znaleziona', T(5, 'znalazła') + 0.26, NIL - 0.06)
  naLuki(C5, s6, ZOLTE, 'y~', s5 + 0.06, [0, H.YG * 0.6, 0])
  B.N.push({
    od: PA5[0],
    doo: s6 + 0.08,
    el: (t) => {
      const wy = k(t, s6 - 0.18, s6 + 0.06, IN)
      const krop = Math.floor(9 * k(t, PA5[1] + 0.2, PA5[1] + 0.7, (v) => v))
      return (
        <>
          <Pasmo id="w5a" cy={1260} W={128} rozm={86} R={1090} fi={0.6} u={k(t, PA5[0], PA5[0] + 0.42, OUT)} wy={wy} T={[{ tx: 'sieć  ', kol: SZARY, w: 550 }, { tx: NAZWA + 'A' }]} />
          <Pasmo id="w5b" cy={1260} W={128} rozm={86} R={934} fi={0.64} u={k(t, PA5[1], PA5[1] + 0.42, OUT)} wy={wy} T={[{ tx: 'hasło  ', kol: SZARY, w: 550 }, { tx: '•'.repeat(Math.max(1, krop)) }, { tx: '•'.repeat(9 - Math.max(1, krop)), kol: 'transparent' }]} />
          <Pasmo id="w5c" cy={1260} W={128} rozm={80} R={778} fi={0.78} u={k(t, PA5[2], PA5[2] + 0.42, OUT)} wy={wy} T={[{ tx: 'zabezpieczenia  ', kol: SZARY, w: 550 }, { tx: 'WPA2' }]} />
        </>
      )
    },
  })
  B.dz('szum', s5, 0.3)
  B.dz('lampka', s5 + 0.14, 0.6)
  B.dz('uderzenie', F5 + 0.2, 0.8)
  B.dz('powietrze', F5 + 0.4, 0.5)
  B.dz('uderzenie', NIL + 0.04, 0.9)
  PA5.forEach((t) => B.dz('wysun', t + 0.12, 0.6))
  B.dz('klik', PA5[1] + 0.5, 0.5)

  // ═════ 6. Miga na zielono: połączona, sygnał słaby; drukarka jedzie bliżej routera ═════
  const F6 = T(6, 'jest') - 0.26
  const SLA = T(6, 'sygnał') - 0.04
  const JED = T(6, 'przysuń') + 0.02
  const DOJ = T(6, 'routera') + 0.12
  const dx = (t: number) => PX * k(t, JED, DOJ, IOQ)
  const kam6 = diody(s6, [naDiody(s6 - 0.05, 1.25, { x: -0.1 }), naDiody(F6 + 0.5, 1.0, { x: 0.1 })], () => ({ siec: 'g~', faza: s6 + 0.12 }), { p: SIEC, dl: 0.34 })
  podpisD('miga na zielono', T(6, 'miga') - 0.02, F6 - 0.04)
  const k6: Kl[] = [szer(F6 - 0.05, { az: -4 }), szer(JED, { az: 0, d: 128 }), szer(DOJ, { az: 0, d: 114, cel: [-41, 17.5, -12] }), szer(s7 + 0.6, { az: 2, d: 107, cel: [-42, 16.5, -12] })]
  const sl6 = slowo('SŁABY SYGNAŁ', k6, JED)
  B.ujecie({
    od: F6,
    sc: fala(F6, SIEC, kam6),
    poza: (d, t) => {
      const x = dx(t)
      const c = zPrzejazdem(lot(t, k6), x)
      // po dojechaniu dioda przestaje migać
      if (t < DOJ) stan(d, H, 'gotowa', t, { siec: 'g~', faza: s6 + 0.12 })
      else stan(d, H, 'gotowa', t, { siec: 'g' })
      otoczenie(d, x)
      odRoutera(d, t, x, BIEL, { od: F6 - 1.2, mur: 0.3, zasieg: lerp(56, 36, k(t, JED, DOJ, IOQ)), W: lerp(4.8, 6.4, k(t, JED, DOJ)) })
      if (t < JED + 0.2) sl6(d, c, oknoSlowa(t, SLA, JED + 0.08), BIEL, wzlot(t, SLA))
      return { kadr: c, ust: zalane(ZIEL, c, SZ(x)) }
    },
  })
  B.napis('połączona', T(6, 'połączona') - 0.02, SLA - 0.06)
  B.napis('bliżej routera', T(6, 'bliżej') - 0.04, s7 + 0.02)
  B.dz('szum', s6, 0.3)
  B.dz('lampka', s6 + 0.14, 0.6)
  B.dz('uderzenie', F6 + 0.2, 0.8)
  B.dz('uderzenie', SLA + 0.04, 0.9)
  B.dz('wysun', JED + 0.4, 0.9)
  B.dz('powietrze', DOJ + 0.1, 0.5)

  // ═════ 7. Sieć i hasło z komputera: Zebra Setup Utilities, kabel USB na czas ustawiania ═════
  const M = monitorOkien(MON_POZ)
  const PRO = T(7, 'programem')
  const KLW = T(7, 'zebry') + 0.3
  const POD = T(7, 'podłącz') - 0.1
  const USI = T(7, 'es') + 0.04
  const USB = H.ZL.usb
  const PC0 = gniazdoPC(0)
  const ZAS = zasWLewo(H)
  const PL = M.srodek(ZSU, LACZNOSC)
  const PROG = { warstwy: [warstwa(`zsu-wybrana-${KOD}`, ZSU)] }
  const k7: Kl[] = [M.kam(s7 - 0.05, 960, 92, { az: -9 }), M.kam(T(7, 'komputera'), 940, 76, { az: -4 }), M.kam(PRO + 0.34, 800, 63.5, { az: -2 }), M.kam(POD + 0.3, 770, 61, { az: 1 })]
  B.ujecie({
    od: s7,
    sc: fala(s7, [-200, 860], (t) => lot(t, k6), 0.56),
    poza: (d, t) => {
      const c = lot(t, k7)
      stan(d, H, 'gotowa', t, { siec: 'g' })
      papier(d)
      stanowisko(d, PROG)
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.napis('sieć i hasło z komputera', T(7, 'sieć') + 0.02, PRO - 0.08, { y: 44 })
  B.napis('Zebra Setup Utilities', PRO, POD - 0.02, { y: 44 })
  B.N.push({ od: PRO + 0.1, doo: POD + 0.02, el: (t, c) => <Obwod t={t} od={PRO + 0.1} doo={POD + 3} kadr={c} P={M.rogi(ZSU, LACZNOSC)} kol={ZOLTE} ods={6} /> })
  B.N.push({ od: T(7, 'komputera'), doo: POD + 0.02, el: (t, c) => <Kursor t={t} od={T(7, 'komputera')} doo={POD + 0.02} kadr={c} p={lerp3([PL[0] + 13, PL[1] + 9, PL[2]], [PL[0] + 3.2, PL[1] - 0.1, PL[2]], k(t, PRO - 0.2, KLW - 0.1, IO))} klik={[KLW]} /> })
  B.dz('szum', s7 + 0.1, 0.5)
  B.dz('klik', KLW, 1)
  const naWtyk = (t: number, o: { az: number; el?: number; d: number; dx?: number; dy?: number }): Kl => ({ t, az: o.az, el: o.el ?? 17, d: o.d, cel: [USB[0] + (o.dx ?? 0.6), USB[1] + (o.dy ?? 0.7), USB[2] - 1.4], fov: 26 })
  const k7u: Kl[] = [naWtyk(POD - 0.05, { az: 152, d: 36, dy: 2 }), naWtyk(USI - 0.1, { az: 160, d: 26 }), naWtyk(USI + 0.2, { az: 162, d: 26.5 }), naWtyk(s8 + 0.3, { az: 168, d: 34, dx: 2.4, dy: 1 })]
  B.ujecie({
    od: POD,
    krag: { p: PL, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7u)
      stan(d, H, 'gotowa', t, { siec: 'g' })
      papier(d)
      d.zasilanie(1, ZAS)
      stanowisko(d, PROG)
      const w = 5.4 * (1 - k(t, USI - 0.34, USI, IN)) + 0.5 * impuls(t, T(7, 'na') + 0.02, 0.3) * (t < USI - 0.34 ? 1 : 0)
      const { usb } = moje(d)
      const L = usb.ustaw({ druk: w, kon: PC0, sr: srUSB(H, w) })
      usb.sygnal(strumien(t, L * 0.6, { od: USI + 0.02, dt: 0.3, v: 70, kol: NIEB, ogon: 9 }), 0.8)
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.napis('na ten czas kabel USB', T(7, 'na') - 0.06, s8 - 0.04)
  B.dz('szum', POD, 0.4)
  B.dz('wtyczka', USI, 1)
  B.dz('klik', USI + 0.02, 0.8)

  if (H.z620) {
    // ═════ 8 (ZD620). Reset sieci z menu NETWORK; bez niego zostają stare dane ═════
    const a = T(8, 'po') + 0.02
    const POZ = ['ACTIVE PRINT SERVER', 'PRIMARY NETWORK', 'WIRED IP ADDRESS', 'WLAN IP ADDRESS', 'IP PORT', 'IP ALTERNATE PORT', 'RESET NETWORK']
    const RES = T(8, 'reset') - 0.04
    const OKK = T(8, 'zmianie') + 0.24
    const KRO: { t: number; kl: 'lewyDolny' | 'prawo' | 'ok'; e: StanWysw }[] = [
      { t: a, kl: 'lewyDolny', e: { e: 'menu', wyb: 0 } },
      { t: a + 0.24, kl: 'prawo', e: { e: 'menu', wyb: 1 } },
      { t: a + 0.42, kl: 'prawo', e: { e: 'menu', wyb: 2 } },
      { t: OKK, kl: 'ok', e: { e: 'kom', l: [POZ[0]] } },
      ...POZ.slice(1).map((n, i) => ({ t: lerp(OKK + 0.14, RES, i / (POZ.length - 2)), kl: 'prawo' as const, e: { e: 'kom' as const, l: [n] } })),
    ]
    const BEZ = T(8, 'bez') - 0.1
    const k8: Kl[] = [kl(s8 - 0.05, K.panel, { dm: 0.94 }), kl(OKK, K.panel, { az: -4, dm: 0.84 }), kl(BEZ + 0.3, K.panel, { az: -2, dm: 0.78 })]
    B.ujecie({
      od: s8,
      krag: { p: USB, dl: 0.36 },
      poza: (d, t) => {
        const c = lot(t, k8)
        const n = KRO.filter((q) => t >= q.t + 0.03)
        const e: StanWysw = n.length ? n[n.length - 1].e : { e: 'gotowa' }
        // po resecie sieć łączy się od nowa: dioda gaśnie
        stan(d, H, 'gotowa', t, { siec: t < RES + 0.32 ? 'g' : null, ekran: e })
        papier(d)
        for (const q of ['lewyDolny', 'prawo', 'ok'] as const) d.wcisnij(q, Math.max(0, ...KRO.filter((z) => z.kl === q).map((z) => wcis(t, z.t))))
        return { kadr: c, ust: swiatlo(c) }
      },
    })
    B.R.push({ i: 'prawo', od: a + 0.2, doo: a + 0.44 })
    B.napis('menu NETWORK', a + 0.3, T(8, 'zrób') - 0.02)
    B.napis('reset sieci', T(8, 'zrób') + 0.06, BEZ - 0.02)
    KRO.forEach((q, i) => B.dz('klik', q.t, i < 4 ? 0.8 : 0.45))
    B.dz('szum', s8, 0.35)
    B.dz('uderzenie', RES + 0.32, 0.6)
    const k8d: Kl[] = [DOL(BEZ - 0.05, { az: 5 }), DOL(s9 + 0.3, { az: -4, d: 92 * H.F })]
    B.ujecie({
      od: BEZ,
      krag: { p: H.EKR.sr, dl: 0.36 },
      poza: (d, t) => {
        const c = lot(t, k8d)
        stan(d, H, 'gotowa', t)
        papier(d)
        return { kadr: c, ust: zalane(ZOLTE, c) }
      },
    })
    const PA8 = [BEZ + 0.3, T(8, 'pamięta') - 0.06]
    const STA = T(8, 'stare')
    B.N.push({
      od: PA8[0],
      doo: s9 + 0.08,
      el: (t) => {
        const wy = k(t, s9 - 0.18, s9 + 0.06, IN)
        return (
          <>
            <Pasmo id="w8a" cy={1290} R={1010} u={k(t, PA8[0], PA8[0] + 0.42, OUT)} wy={wy} T={[{ tx: 'nowe dane  ', kol: SZARY, w: 550 }, { tx: NAZWA + 'A' }]} />
            <Pasmo id="w8b" cy={1290} fi={0.74} rozm={86} R={826} u={k(t, PA8[1], PA8[1] + 0.42, OUT)} wy={wy} T={[{ tx: 'w drukarce  ', kol: SZARY, w: 550 }, { tx: NAZWA }, { tx: 'a', kol: t >= STA ? CZERW : TUSZ }]} />
          </>
        )
      },
    })
    B.napis('bez resetu stare dane', BEZ + 0.24, s9 - 0.1)
    PA8.forEach((t) => B.dz('wysun', t + 0.12, 0.6))
    B.dz('uderzenie', BEZ + 0.2, 0.7)
    B.dz('uderzenie', STA + 0.04, 0.6)
  } else {
    // ═════ 8 (ZD621). Opcje wyłączone w drukarkach kupionych po 1 sierpnia 2025: najpierw hasło ═════
    const RAD = M.srodek(KREATOR, KREATOR.dhcp)
    const PLA = T(8, 'drukarki') - 0.22
    const DZI = T(8, 'pierwszym') + 0.06
    const MAJ = T(8, 'mają')
    const WYL = T(8, 'wyłączoną')
    const NAJ = T(8, 'najpierw')
    const HAS = T(8, 'ustaw') + 0.02
    const OTW = T(8, 'hasło') + 0.28
    const PROB = [T(8, 'możesz') + 0.1, T(8, 'zmienić') + 0.16]
    const k8: Kl[] = [M.kam(s8 - 0.05, 860, 54, { az: 5 }), M.kam(PROB[0], 780, 42, { az: 3 }), M.kam(PLA + 0.4, 780, 38, { az: 1 })]
    B.ujecie({
      od: s8,
      krag: { p: USB, dl: 0.36 },
      poza: (d, t) => {
        const c = lot(t, k8)
        stan(d, H, 'gotowa', t, { siec: 'g' })
        papier(d)
        stanowisko(d, { warstwy: [warstwa('kreator-ip', KREATOR)] })
        return { kadr: c, ust: swiatloSz(c) }
      },
    })
    B.N.push({ od: s8 + 0.16, doo: PLA + 0.04, el: (t, c) => <Kursor t={t} od={s8 + 0.16} doo={PLA + 0.04} kadr={c} p={lerp3([RAD[0] + 8, RAD[1] - 7, RAD[2]], [RAD[0] + 1.55, RAD[1] - 0.05, RAD[2]], k(t, s8 + 0.1, PROB[0] - 0.02, IO))} klik={PROB} /> })
    B.N.push({ od: PROB[0] + 0.1, doo: PLA + 0.04, el: (t, c) => <Obwod t={t} od={PROB[0] + 0.1} doo={PLA + 0.04} kadr={c} P={M.rogi(KREATOR, KREATOR.dhcp)} kol={CZERW} ods={7} /> })
    B.napis('ustawień nie można zmienić', T(8, 'nie') - 0.05, PLA - 0.02, { y: 44 })
    for (const a of PROB) B.dz('klik', a, 0.7)
    B.dz('szum', s8, 0.35)
    // drukarka po lewej, karty po prawej; bok = o ile cm kadr jest przesunięty w prawo
    const obok = (t: number, az: number, el: number, dm: number, bok: number): Kl => kl(t, K.przod, { az, el, dm, cel: [bok * H.F * Math.cos((az * Math.PI) / 180), H.YG * 0.5, -bok * H.F * Math.sin((az * Math.PI) / 180)] })
    B.ujecie({
      od: PLA,
      krag: { p: RAD, dl: 0.4 },
      poza: (d, t) => {
        const c = lot(t, [obok(PLA - 0.05, -22, 13, 1.34, 12.4), obok(NAJ - 0.14, -17, 11, 1.4, 13), obok(NAJ + 0.36, -15, 11, 1.52, 18.4), obok(s9 + 0.3, -13, 10, 1.54, 18.8)])
        stan(d, H, 'gotowa', t, { siec: 'g' })
        papier(d)
        return { kadr: c, ust: zalane(ZOLTE, c) }
      },
    })
    const CX = 1330
    B.N.push({ od: PLA + 0.2, doo: MAJ + 0.3, el: (t) => <Kalendarz t={t} od={PLA + 0.2} dz={DZI} doo={MAJ + 0.24} x={CX} y={580} mies="sierpień" rok="2025" rk={DZI + 0.86} dzien="1" /> })
    B.N.push({ od: MAJ + 0.06, doo: s9 + 0.02, el: (t) => <Opcje t={t} od={MAJ + 0.06} doo={s9 + 0.02} x={lerp(CX, 1075, k(t, NAJ - 0.12, NAJ + 0.3, IO))} y={600} tyt="Opcje sieciowe" wyl={[WYL - 0.05, null, WYL + 0.12]} wl={OTW + 0.1} /> })
    B.N.push({ od: NAJ, doo: s9 + 0.02, el: (t) => <KlodkaHaslo t={t} od={NAJ} ha={HAS} otw={OTW} doo={s9 + 0.02} x={1655} y={600} /> })
    B.napis('kupione po 1 sierpnia 2025', T(8, 'kupione') - 0.05, MAJ - 0.08)
    B.napis('część opcji wyłączona', MAJ + 0.22, NAJ - 0.1)
    B.napis('najpierw ustaw hasło', NAJ + 0.02, s9 - 0.04)
    B.dz('uderzenie', PLA + 0.34, 0.7)
    B.dz('dotyk', DZI + 0.06, 0.8)
    B.dz('dotyk', DZI + 0.92, 0.7)
    B.dz('szum', MAJ + 0.1, 0.5)
    B.dz('przelacznik', WYL - 0.02, 0.8)
    B.dz('przelacznik', WYL + 0.16, 0.8)
    B.dz('uderzenie', NAJ + 0.12, 0.7)
    for (let i = 0; i < 6; i++) B.dz('dotyk', lerp(HAS, OTW - 0.18, i / 5), 0.6)
    B.dz('kaseta', OTW + 0.02, 0.8)
  }

  // ═════ 9. Piąta dioda świeci na zielono i już nie miga: zielone zalanie, GOTOWE, pełne fale od routera ═════
  const MOC = T(9, 'gotowe') - 0.02
  const F9 = MOC - 0.38
  const JUZ = T(9, 'już') - 0.04
  const STO = s9 + 0.12
  // miga jeszcze chwilę, potem świeci bez przerwy
  const kam9 = diody(s9, [naDiody(s9 - 0.05, 1.3, { x: -0.2 }), naDiody(JUZ, 1.08, { x: 0.05 }), naDiody(F9 + 0.5, 0.96, { x: 0.15 })], (t) => (t < T(9, 'świeci') - 0.06 ? { siec: 'g~', faza: STO } : { siec: 'g' }), { p: H.LED, dl: 0.36 })
  bly(T(9, 'świeci') - 0.04, '#2BC255')
  podpisD('świeci na zielono', T(9, 'świeci') + 0.02, JUZ - 0.02)
  podpisD('już nie miga', JUZ + 0.02, F9 - 0.02)
  const k9: Kl[] = [kl(F9 - 0.05, K.przod, { az: -10, el: 8, dm: 1.56, cel: [0, H.YG * 0.7, 0] }), kl(s10 + 0.4, K.przod, { az: -4, el: 8, dm: 1.42, cel: [0, H.YG * 0.7, 0] })]
  const sl9 = haslo({ tx: 'GOTOWE', ref: lot(s10 - 0.3, k9, { dryf: 0 }), szer: 0.74 })
  const DR9 = MOC - 0.1
  B.ujecie({
    od: F9,
    sc: fala(F9, SIEC, kam9, 0.54),
    poza: (d, t) => {
      const c = lot(t, k9)
      stan(d, H, 'gotowa', t, { siec: 'g' })
      const p = bieg(t, DR9, s10 + 0.05, 8)
      d.barwiaca({ posuw: p })
      d.etykiety({ posuw: p, wystaje: Math.min(11.5, 0.5 + p), druk: 'druk' })
      for (let i = Math.floor((t - F9) / CO); i >= 0; i--) {
        const R = 12 + 34 * (t - F9 - i * CO)
        if (R < 62) for (const q of [0, Math.PI]) moje(d).f.luk([0, H.YG * 0.5, -3], q, R, 3.4 * (1 - k(R, 46, 62, (v) => v)) * k(R, 12, 18, (v) => v), Math.asin(Math.min(1, (H.YG * 0.46) / R)), BIEL)
      }
      sl9(d, c, oknoSlowa(t, MOC - 0.08, s10 + 0.12), BIEL, { dy: -0.9 * (1 - k(t, MOC - 0.08, MOC + 0.14, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, c) }
    },
  })
  B.dz('szum', s9, 0.35)
  B.dz('lampka', T(9, 'świeci') - 0.04, 1)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', DR9, 0.45, { dl: s10 + 0.05 - DR9 })

  // ═════ 10. Świeci na czerwono bez przerwy: znak nad drukarką rozsypuje się, uszkodzona karta Wi-Fi ═════
  const CZE = s10 + 0.2
  const F10 = T(10, 'karta') - 0.26
  const ROZ = [T(10, 'może'), T(10, 'może') + 0.2, T(10, 'może') + 0.4]
  const zgl = T(10, 'zgłoś')
  const kam10 = diody(s10, [naDiody(s10 - 0.05, 1.3, { x: -0.2 }), naDiody(F10 + 0.5, 0.96, { x: 0.15 })], (t) => ({ siec: t > CZE ? 'r' : 'g' }), { p: H.WYL, dl: 0.36 })
  bly(CZE, '#FF3B2E')
  podpisD('świeci bez przerwy', T(10, 'na') - 0.02, F10 - 0.03)
  const k10: Kl[] = [naZnak(F10 - 0.05, 12, 1.62), naZnak(zgl + 0.4, -10, 1.5)]
  B.ujecie({
    od: F10,
    sc: fala(F10, SIEC, kam10),
    poza: (d, t) => {
      const c = lot(t, k10)
      stan(d, H, 'gotowa', t, { siec: 'r' })
      papier(d)
      const { f } = moje(d)
      f.znak(ZNK, '#A81712', [1, 1, 1], { kropka: 1 })
      // łuki zsuwają się po kolei, od największego
      ;[4, 7.6, 11.2].forEach((R, i) => {
        const u = Math.max(0, t - ROZ[2 - i])
        f.luk([ZNK[0] + (i % 2 ? 7 : -7) * u, ZNK[1] - 30 * u * u, ZNK[2] + 0.05 + 0.02 * i], Math.PI / 2 + (i % 2 ? -1.4 : 1.4) * u, R, 2.3, 0.82, BIEL, 1 - k(t, ROZ[2 - i] + 0.24, ROZ[2 - i] + 0.5))
      })
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.napis('uszkodzona karta Wi-Fi', T(10, 'karta') + 0.12, zgl - 0.14, { y: 48 })
  B.dz('szum', s10, 0.35)
  B.dz('lampka', CZE, 1)
  B.dz('uderzenie', F10 + 0.2, 0.9)
  ROZ.forEach((t) => B.dz('dotyk', t + 0.04, 0.7))
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: ZNK })
  return q
}

const OKNA620 = ['zsu-wybrana-zd620']
const OKNA621 = ['zsu-wybrana-zd621', 'kreator-ip']
export const Zd620dWifi = utworzFilm('ZD620d', wifi, OKNA620)
export const Zd620tWifi = utworzFilm('ZD620t', wifi, OKNA620)
export const Zd621dWifi = utworzFilm('ZD621d', wifi, OKNA621)
export const Zd621tWifi = utworzFilm('ZD621t', wifi, OKNA621)
