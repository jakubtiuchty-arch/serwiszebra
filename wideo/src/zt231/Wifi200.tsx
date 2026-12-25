import React from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, OUT, TUSZ, clamp01, k, lerp } from '../hc100/wspolne'
import { Kursor, Obwod } from '../zd220/kableNakladki'
import { ZSU, monitorOkien, otworz, warstwa } from '../zd220/okna'
import { CZERW, IOQ, SPR, czerwono, jasno, lot, type Kl } from './Film'
import { KL, kadry200, menu200, poz, type KrokMenu } from './Zestaw200'
import { zlacza } from './dodatki'
import type { Drukarka } from './model'
import { ZIEL, ZOLTE, bl, cien, oknoSlowa, panel, poWlaczeniu200, scenaKoncowa, utworzFilm, wBok, zalane, type Budowa, type Koniec, type St, type Ujecie } from './Zestaw'
import type { Poza } from './Zasoby'

// Drukarka nie łączy się z Wi-Fi. Motyw: fale zasięgu. Od routera idą łuki znaku Wi-Fi: grube w środku, zwężone na końcach, słabsze
// z odległością i za przeszkodą. Każdy etap łączenia zaczyna się przy tej samej diodzie, a kolor NETWORK rozchodzi się od niej łukami
// po całym kadrze. Nazwa sieci, hasło i zabezpieczenia to trzy łuki znaku nad drukarką.

const BIEL = '#FFFFFF'
const NIC = 'M0 0Z'
type P2 = [number, number]

// ───────────────────────── fale w przestrzeni ─────────────────────────

const RT: V3 = [-104, 0, -40] // router
const MUR: V3 = [-55, 0, -45] // przeszkoda między routerem a drukarką
const ANT_R: V3 = [RT[0], 11, RT[2]] // środek łuków
const N_LUK = 56

class Fale {
  private L: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = []
  private n = 0
  mur: THREE.Mesh
  constructor(d: Drukarka) {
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
    this.mur = new THREE.Mesh(new RoundedBoxGeometry(7, 40, 38, 4, 0.5), new THREE.MeshPhysicalMaterial({ color: '#DDE3E7', roughness: 0.8 }))
    this.mur.castShadow = this.mur.receiveShadow = true
    d.g.add(this.mur)
    this.ukryj()
  }
  ukryj() {
    this.n = 0
    this.L.forEach((m) => (m.visible = false))
    this.mur.visible = false
  }
  /** łuk o promieniu R i grubości W w środku; kier = kierunek w płaszczyźnie xy (rad), fi = połowa rozwarcia (rad) */
  luk(s: V3, kier: number, R: number, W: number, fi: number, kol: string, moc = 1) {
    const m = this.L[this.n++]
    if (!m || W < 0.05 || moc < 0.01 || R < 0.5) return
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
}
const WL = new WeakMap<Drukarka, Fale>()
const moje = (d: Drukarka): Fale => {
  let f = WL.get(d)
  if (!f) {
    const n = (f = new Fale(d))
    d.poZeruj.push(() => n.ukryj())
    WL.set(d, n)
  }
  return f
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
/** Nowa scena wchodzi falą od punktu p: najpierw dwa łuki, za nimi cały kolor. Łuki biegną w stronę większej części kadru. */
const fala = (a: number, p: V3 | P2, kadr: (t: number) => Kadr, dl = 0.62): NonNullable<Ujecie['sc']> => (t) => {
  if (t >= a + dl) return null
  if (t < a) return NIC
  const [X, Y] = p.length === 2 ? p : naEkran(kadr(t), p)
  const [x, y] = [Math.max(-260, Math.min(2180, X)), Math.max(-260, Math.min(1340, Y))]
  const Rm = Math.max(...[0, 1920].flatMap((q) => [0, 1080].map((r) => Math.hypot(q - x, r - y))))
  const u = (t - a) / dl
  const R = Rm * 1.5 * k(u, 0, 1, (v) => v ** 1.25)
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
const Pasmo: React.FC<{ id: string; R: number; T: Kawalek[]; u: number; wy?: number; cx?: number; cy?: number; W?: number; fi?: number; rozm?: number; tlo?: string; dx?: number; zam?: { na: Kawalek; u: number } }> = ({ id, R, T, u, zam, wy = 0, cx = 960, cy = 1330, W = 142, fi = 0.62, rozm = 92, tlo = BIEL, dx = 0 }) => {
  if (u <= 0.002 || wy >= 0.998) return null
  const r = lerp(R - 330, R, u) + 240 * wy
  const n = 60
  const A: string[] = []
  const B: string[] = []
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * 2 - 1
    const a = Math.PI / 2 - x * fi
    // prawie stała grubość, końce schodzą w szpic
    const w = W * (1 - Math.abs(x) ** 7) ** 0.7
    A.push(`${(cx + dx + (r + w / 2) * Math.cos(a)).toFixed(1)} ${(cy - (r + w / 2) * Math.sin(a)).toFixed(1)}`)
    B.push(`${(cx + dx + (r - w / 2) * Math.cos(a)).toFixed(1)} ${(cy - (r - w / 2) * Math.sin(a)).toFixed(1)}`)
  }
  const rb = r - rozm * 0.35
  const q = (s: number) => `${(cx + dx + rb * Math.cos(Math.PI / 2 - s * fi)).toFixed(1)} ${(cy - rb * Math.sin(Math.PI / 2 - s * fi)).toFixed(1)}`
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: clamp01(u * 2.5) * (1 - wy) }}>
      <path d={`M${A.join('L')}L${B.reverse().join('L')}Z`} fill={tlo} />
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
const SZARY = '#62727D'
const wPunkt = (c: Kadr, x: number, y: number): Kadr => ({ ...wBok(c, (x - 960) / 1920), dy: (c.dy ?? 0) + (y - 540) / 1080 })

// ───────────────────────── film ─────────────────────────

const PX = -62 // o tyle drukarka podjeżdża w stronę routera
const MON: V3 = [64, 0, -14]
const M = monitorOkien(MON)
const LACZNOSC = [240, 1512, 1100, 1590] as const // Configure Printer Connectivity

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const Z230 = H.w === 'ZT230'
  const { LED } = H
  const { DP, PAN } = kadry200(H)
  const ZL = zlacza(H.w)
  const [US, WY] = [ZL.usb, ZL.wlacznik]
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  const ANT: V3 = [-8.35, 25.4, ZL.sieciowe[2]] // złącze anteny na karcie, nad gniazdem

  // ───── chwile ─────
  const NIE = T(1, 'nie') - 0.04
  const ET = [T(2, 'na', 2) - 0.02, T(2, 'etapie') - 0.06, T(2, 'etapie') + 0.2] // trzy łuki: trzy etapy
  const UTK = T(2, 'utknęła') - 0.04
  const F3 = T(3, 'na') - 0.06 // czerwona fala
  const F4 = T(4, 'na') - 0.02
  const F5 = T(5, 'na') - 0.02
  const PA3 = [T(3, 'nazwa') - 0.08, T(3, 'nazwa') + 0.34]
  const LIT = T(3, 'litery') + 0.2 // litera poprawiona
  const PA4 = [T(4, 'sprawdź') - 0.02, T(4, 'hasło') - 0.06, T(4, 'rodzaj') - 0.04]
  const JED = T(5, 'przysuń') - 0.06
  const DOJ = T(5, 'routera') + 0.1
  const DOK = T(5, 'dokręć') - 0.04
  const DOB = T(5, 'antenę') + 0.42 // antena do oporu
  const F6 = s6 + 0.02
  const KLW = T(6, 'zebry') + 0.24
  const QU: P2 = [T(6, 'podłącz') - 0.06, Z230 ? s7 + 0.12 : T(7, 'zrób') - 0.42] // ćwiartka z gniazdem USB
  const USI = T(6, 'es') + 0.04
  const MOC = s8 + 0.5
  const got = T(8, 'gotowe')
  const F9 = T(9, 'na') + 0.02
  const zgl = T(9, 'zgłoś')
  const KAR = T(9, 'karta')
  // ZT220: wyłącznik; ZT230: menu
  const OFF = Z230 ? 1e6 : T(7, 'zrób') + 0.06
  const ON = Z230 ? 1e6 : T(7, 'sieci') + 0.24
  const QW: P2 = Z230 ? [1e6, 1e6] : [T(7, 'zmianie') - 0.04, T(7, 'drukarka') - 0.02]
  const MA = Z230 ? s7 + 0.02 : 1e6
  const RES = Z230 ? T(7, 'sieci') + 0.2 : 1e6
  const MB = Z230 ? RES + 0.46 : 1e6
  const PA7 = T(7, 'drukarka') + 0.16
  const NOW = T(7, 'stare') // zła litera w nazwie sieci czerwienieje

  // ───── drukarka jedzie w stronę routera (wszystko liczone w jej układzie) ─────
  const px = (t: number) => PX * k(t, JED, DOJ, IOQ)

  // ───── kamera (współrzędne świata: po przejeździe drukarka stoi w PX) ─────
  const LK = (t: number, x: number, o: Partial<Kl> = {}): Kl => {
    // ostatnia dioda stoi zawsze w tym samym miejscu, z lewej na dole
    const d = o.d ?? 15
    const cm = 1080 / (2 * d * Math.tan((14 * Math.PI) / 180))
    return { t, az: 0, el: 4, fov: 28, ...o, d, cel: [LED(4)[0] + 160 / cm + x, LED(4)[1] + 180 / cm, LED(4)[2]] }
  }
  const OV = { az: -3, el: 7, d: 182, cel: [-47, 32, -20] as V3, fov: 28 }
  const OV2 = { ...OV, d: 148, cel: [-73, 30.5, -16] as V3 }
  const DOL = (x: number, o: Partial<Kl> = {}): Omit<Kl, 't'> => ({ az: 0, el: 5, d: 112, cel: [x, 32, 0], fov: 28, ...o })
  const TYL = (x: number): Omit<Kl, 't'> => ({ az: -148, el: 7, d: 40, cel: [ANT[0] - 0.2 + x, ANT[1] + 2, ANT[2] - 1], fov: 28 })
  const K: Kl[] = [
    { t: 0, ...OV, az: -7, d: 190 },
    { t: s2 - 0.06, ...OV, az: 1, d: 179 },
    { t: T(2, 'ostatnią') - 0.06, az: -8, el: 5, d: DP * 1.05, cel: [PAN[0], PAN[1] + 0.8, PAN[2]], fov: 28 },
    LK(T(2, 'dioda') + 0.2, 0, { d: 16 }),
    LK(F3 + 0.12, 0, { d: 14.6, az: 3 }),
    LK(T(3, 'szuka') - 0.34, 0, { d: 14.2, az: 5 }),
    { t: T(3, 'szuka') + 0.18, ...OV, az: -2, d: 184 },
    { t: PA3[0] - 0.12, ...OV, az: 1, d: 180 },
    { t: PA3[0] + 0.52, ...DOL(0) },
    { t: LIT + 0.34, ...DOL(0, { d: 106, az: 2 }) },
    LK(F4 - 0.16, 0, { d: 15.6, az: -3 }),
    LK(F4 + 0.2, 0, { d: 14.8 }),
    LK(T(4, 'znalazła') - 0.34, 0, { d: 14.2, az: -5 }),
    { t: T(4, 'znalazła') + 0.2, ...OV, az: 2, d: 184 },
    { t: PA4[0] - 0.06, ...OV, az: -2, d: 180 },
    { t: PA4[0] + 0.52, ...DOL(0) },
    { t: s5 - 0.22, ...DOL(0, { d: 107, az: -2 }) },
    LK(F5 - 0.14, 0, { d: 15.6, az: 3 }),
    LK(F5 + 0.2, 0, { d: 14.8 }),
    LK(T(5, 'jest') - 0.4, 0, { d: 14.2, az: 5 }),
    { t: T(5, 'połączona') + 0.02, ...OV, az: -4, d: 183 },
    { t: JED, ...OV, az: 0, d: 180 },
    { t: DOJ, ...OV, az: 3, d: 172, cel: [-58, 31, -20] },
    { t: DOJ + 0.7, ...OV, az: 4, d: 170, cel: [-58, 31, -20] },
  ]
  const mk = (t: number, u: number, d: number): Kl => { const z = M.kam(t, u, d); return { ...z, fov: 27, cel: [z.cel[0] + PX, z.cel[1], z.cel[2]] } }
  K.push(
    mk(F6 - 0.1, 960, 88),
    mk(F6 + 0.62, 960, 80),
    mk(T(6, 'programem'), 960, 70),
    mk(KLW + 0.2, 960, 65),
    mk(QU[0] + 0.5, 1230, 78),
    mk(Z230 ? s7 + 0.1 : QW[0] + 0.1, 1230, 76)
  )
  if (!Z230) K.push(mk(QW[0] + 0.5, 940, 84), mk(QW[1] - 0.24, 940, 82))
  K.push(
    { t: PA7 + 0.24, ...DOL(PX, { d: 112 }) },
    { t: MOC - 0.62, ...DOL(PX, { d: 106, az: 2 }) },
    LK(MOC - 0.1, PX, { d: 15.6, az: -3 }),
    LK(T(8, 'miga') - 0.04, PX, { d: 14.4, az: 3 }),
    { t: got + 0.08, ...OV2, az: -2 },
    { t: s9 - 0.02, ...OV2, az: 2, d: 144 },
    LK(F9 - 0.12, PX, { d: 15.6, az: -3 }),
    LK(KAR + 0.4, PX, { d: 14, az: 2 })
  )
  const kam = (t: number): Kadr => {
    const c = lot(t, K, { dryf: 0.35 })
    const x = px(t)
    return { ...c, poz: [c.poz[0] - x, c.poz[1], c.poz[2]], cel: [c.cel[0] - x, c.cel[1], c.cel[2]] }
  }
  // tył drukarki z anteną: odsłania go fala, więc ma własną kamerę
  const [AN, KA9] = [DOJ - 0.02, KAR - 0.16]
  const kamA = (t: number) => lot(t, [{ t: AN, ...TYL(0), az: -143, d: 44 }, { t: DOB + 0.1, ...TYL(0), az: -152, d: 34 }, { t: F6 + 0.7, ...TYL(0), az: -154, d: 33 }], { dryf: 0.3 })
  const kamT = (t: number) => lot(t, [{ t: KA9, ...TYL(0), az: -145, d: 45 }, { t: zgl + 0.6, ...TYL(0), az: -155, d: 35 }], { dryf: 0.3 })
  const cn = (c: Kadr, t: number) => {
    const x = k(Math.hypot(c.poz[0] - c.cel[0], c.poz[1] - c.cel[1], c.poz[2] - c.cel[2]), 60, 140, (v) => v)
    const q = cien(c)
    return { ...q, cienR: lerp(q.cienR!, 74, x), cienCel: (q.cienCel as V3).map((v, i) => lerp(v, [-48 - px(t), 12, -18][i], x)) as V3 }
  }

  // ───── fale ─────
  type Swiat = 'j' | 'c' | 'y' | 'z' | 'g' | 'r'
  const V = 82 // cm/s
  const CO = 0.6 // co ile sekund nowa fala
  /** fale od routera; zasieg = gdzie gasną (cm), mur = ile zostaje za przeszkodą */
  const odRoutera = (f: Fale, t: number, kol: string, o: { od?: number; zasieg?: number; mur?: number; W?: number; roz?: number } = {}) => {
    const { od = -4, zasieg = 128, mur = 0.5, W = 7.4, roz = 1 } = o
    const s: V3 = [ANT_R[0] - px(t), ANT_R[1], ANT_R[2]]
    const Rm = MUR[0] - RT[0]
    const n0 = Math.floor((t - od) / CO)
    for (let i = n0; i >= 0 && i > n0 - 4; i--) {
      const R = 7 + V * (t - od - i * CO)
      if (R > zasieg) continue
      const os = 1 - (1 - mur) * k(R, Rm - 3, Rm + 5, (v) => v)
      const w = W * (1 - 0.5 * (R / 128)) * os * (1 - k(R, zasieg - 16, zasieg, (v) => v)) * k(R, 6, 16, (v) => v)
      f.luk(s, 0.02, R, w, roz * lerp(0.95, 0.3, clamp01(R / 100) ** 0.8), kol)
    }
  }
  /** fale od drukarki w stronę routera: szukanie sieci albo logowanie */
  const odDrukarki = (f: Fale, t: number, kol: string, o: { od: number; doo: number; zasieg: number; W?: number }) => {
    const s: V3 = [ANT[0], 25, ANT_R[2]]
    for (let i = 0; i < 6; i++) {
      const t0 = o.od + i * CO
      if (t0 > o.doo || t < t0) continue
      const R = 7 + V * (t - t0)
      if (R > o.zasieg) continue
      f.luk(s, Math.PI + 0.14, R, (o.W ?? 5) * (1 - 0.45 * (R / 110)) * (1 - k(R, o.zasieg - 14, o.zasieg, (v) => v)) * k(R, 6, 16, (v) => v), lerp(0.8, 0.32, clamp01(R / 95)), kol)
    }
  }

  // ───── stan sceny ─────
  const mig = (t: number, c: 'r' | 'y' | 'g', od: number): St => (bl(t, od) > 0.5 ? c : null)
  const stan = (d: Drukarka, t: number, w: Swiat) => {
    const x = px(t)
    const f = moje(d)
    // ── diody i ekran
    const net: St = w === 'c' ? mig(t, 'r', F3) : w === 'y' ? mig(t, 'y', F4) : w === 'z' ? mig(t, 'g', F5) : w === 'g' ? 'g' : w === 'r' ? 'r' : t < Math.min(OFF, RES + 0.1) ? mig(t, 'r', F3) : t >= MOC - 0.04 ? 'g' : null
    let st: St[] = ['g', null, null, null, net]
    if (w === 'j' && t >= OFF) st = t < ON ? [null, null, null, null, null] : t < MOC - 0.04 ? poWlaczeniu200(t - ON) : st
    panel(d, st)
    if (Z230) d.lcd({ b: 'V72.20.25Z' })
    d.dod.wlacznik(1 - k(t, OFF - 0.03, OFF + 0.03, (v) => v) + k(t, ON - 0.03, ON + 0.03, (v) => v))
    d.dod.zasilanie(0, { poz: [240, 0.4, -70], obrY: -Math.PI / 2 }, [[-5.6, 0.6, -38], [8, 0.4, -50], [60, 0.4, -62]])
    d.dod.wtykSc.visible = false
    // ── antena: do sceny 5 luźna, potem dokręcona do oporu
    const luz = 1 - k(t, DOK + 0.02, DOB, IO)
    const A = d.op.antenaWifi
    A.visible = true
    A.position.set(ANT[0], ANT[1], ANT[2] - 0.08 - 0.62 * luz)
    A.rotation.z = -4 * Math.PI * luz
    // ── router i przeszkoda
    d.dod.router.visible = true
    d.dod.router.position.set(RT[0] - x, 0, RT[2])
    d.dod.ledRouter(1)
    f.mur.visible = true
    f.mur.position.set(MUR[0] - x, 20, MUR[2])
    // ── fale
    if (w === 'j' && t < s3 + 1) odRoutera(f, t, TUSZ, { od: -1.55, zasieg: 88 })
    if (w === 'c') {
      odRoutera(f, t, '#F0918A', { zasieg: 60, mur: 0.2 })
      odDrukarki(f, t, BIEL, { od: T(3, 'szuka') - 0.2, doo: PA3[0], zasieg: 52, W: 6.4 })
    }
    if (w === 'y') {
      odRoutera(f, t, TUSZ, { od: T(4, 'znalazła') - 1.0 })
      odDrukarki(f, t, BIEL, { od: T(4, 'nie') - 0.1, doo: T(4, 'zalogować') + 0.1, zasieg: 98, W: 6.6 })
    }
    if (w === 'z') odRoutera(f, t, BIEL, { od: s5 - 2, mur: lerp(0.34, 0.5, 0) })
    if (w === 'g') odRoutera(f, t, BIEL, { od: s8 - 2, W: 8, roz: 0.82 })
    // ── komputer z programem Zebry
    if (w === 'j' && t > s6 - 0.2 && t < MOC + 0.7) {
      d.op.pokazMonitor(MON, 0, { warstwy: [warstwa(`zsu-wybrana-${Z230 ? 'zt230' : 'zt220'}`, ZSU, otworz(t, F6 + 0.3))] })
      d.dod.usb(5.5 * (1 - k(t, USI - 0.2, USI, IN)), [[US[0] - 1, 1.4, -26], [6, 0.35, -34], [34, 0.35, -33], [MON[0] - 8, 0.35, MON[2] - 13], [MON[0] - 1, 5, MON[2] - 12]])
    }
  }

  const slowo = (d: Drukarka, t: number, tx: string, szer: number, kr: number, kol: string, o: { x?: number; y?: number; dy?: number; maxH?: number; z?: number } = {}) => {
    if (kr <= 0.003) return
    const { x = -47, y = 59.5, dy = 0, maxH = 29, z = -72 } = o
    d.haslo(tx, [x - px(t), y + dy, z], Math.min(maxH, szer / d.szerHasla(tx)), 0, kol, kr)
  }
  const wzlot = (t: number, a: number) => -1.4 * (1 - k(t, a, a + 0.28, OUT))
  const swiat = (w: Swiat, kk = kam): Poza => (d, t) => {
    const c = kk(t)
    stan(d, t, w)
    if (w === 'j' && t < s2) slowo(d, t, H.w, 132, 1 - k(t, s2 - 0.24, s2 - 0.08), TUSZ, { y: 59.5, maxH: 31 })
    if (w === 'c') slowo(d, t, 'SZUKA SIECI', 150, oknoSlowa(t, T(3, 'szuka') + 0.04, PA3[0] - 0.1), BIEL, { dy: wzlot(t, T(3, 'szuka') + 0.04) })
    if (w === 'y') slowo(d, t, 'BRAK LOGOWANIA', 158, oknoSlowa(t, T(4, 'nie') - 0.06, PA4[0] - 0.08), TUSZ, { dy: wzlot(t, T(4, 'nie')) })
    if (w === 'z') slowo(d, t, 'SŁABY SYGNAŁ', 156, oknoSlowa(t, T(5, 'sygnał') - 0.04, JED + 0.06), BIEL, { dy: wzlot(t, T(5, 'sygnał')) })
    if (w === 'g') slowo(d, t, 'GOTOWE', 106, k(t, got - 0.06, got + 0.08) * (1 - k(t, s9 - 0.12, s9)), BIEL, { x: -73, y: 54, dy: wzlot(t, got - 0.06), maxH: 22 })
    const q = cn(c, t)
    return { kadr: c, ust: w === 'c' || w === 'r' ? czerwono(q) : w === 'y' ? zalane(ZOLTE, q) : w === 'z' || w === 'g' ? zalane(ZIEL, q) : jasno(q) }
  }
  const [swJ, swC, swY, swZ, swG, swR] = (['j', 'c', 'y', 'z', 'g', 'r'] as Swiat[]).map((w) => swiat(w))

  // ═════ 1. Fale od routera słabną na przeszkodzie i gasną przed drukarką ═════
  B.ujecie({ od: 0, poza: swJ })
  B.dz('szum', 0.3, 0.4)
  B.dz('powietrze', 0.9, 0.4)
  B.dz('powietrze', 1.5, 0.4)
  B.dz('uderzenie', NIE + 0.06, 0.6)
  B.napis('brak połączenia z Wi-Fi', NIE + 0.1, s2 - 0.04, { y: 900 })

  // ═════ 2. Dioda NETWORK i trzy etapy łączenia ═════
  B.dz('szum', s2 + 0.16, 0.6)
  B.podpis('NETWORK', LED(4), T(2, 'dioda') + 0.02, ET[0] - 0.12, 300, -120)
  const GAUGE = [[320, CZERW], [500, ZOLTE], [680, ZIEL]] as const
  B.N.push({
    od: ET[0] - 0.1,
    doo: F3 + 0.3,
    poza: swJ,
    el: (t, c) => {
      const [x, y] = naEkran(c, LED(4))
      return (
        <>
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            {GAUGE.map(([R, kol], i) => {
              const u = k(t, ET[i], ET[i] + 0.3, SPR)
              if (u < 0.01) return null
              const zg = i ? 0.68 * k(t, UTK, UTK + 0.24) : 0
              return <path key={i} d={polksiezyc(x, y, lerp(R - 150, R, u), 128 * Math.min(1, u), 0.7, 0.74)} fill={kol} opacity={clamp01(u * 2) * (1 - zg)} />
            })}
          </svg>
          {GAUGE.map(([R], i) => {
            const u = k(t, ET[i] + 0.08, ET[i] + 0.32, SPR)
            const zg = i ? 0.5 * k(t, UTK, UTK + 0.24) : 0
            return u < 0.02 ? null : (
              <div key={i} style={{ position: 'absolute', left: x + R * Math.cos(0.7), top: y - R * Math.sin(0.7), transform: `translate(-50%,-50%) scale(${u * (i ? 1 : 1 + 0.16 * k(t, UTK, UTK + 0.14, OUT) * (1 - k(t, UTK + 0.14, UTK + 0.4)))})`, fontSize: 104, fontWeight: 800, lineHeight: 1, color: i === 1 ? TUSZ : BIEL, opacity: 1 - zg }}>{i + 1}</div>
            )
          })}
        </>
      )
    },
  })
  B.napis('trzy etapy łączenia', ET[0], UTK - 0.1, { x: 1500, y: 880 })
  B.napis('utknęła na jednym z nich', UTK - 0.02, F3 - 0.06, { x: 1500, y: 880 })
  ET.forEach((t) => B.dz('dotyk', t + 0.06, 0.9))
  B.dz('uderzenie', UTK, 0.6)

  // ═════ 3. Miga na czerwono: szuka sieci; nazwa co do litery ═════
  B.ujecie({ od: F3, doo: F4 + 0.7, sc: fala(F3, LED(4), kam), poza: swC })
  B.napis('1  miga na czerwono', F3 + 0.3, T(3, 'szuka') - 0.1, { x: 1300, y: 880 })
  const NAZWA = 'Magazyn-'
  B.N.push({
    od: PA3[0],
    doo: F4 - 0.2,
    el: (t) => {
      const wy = k(t, F4 - 0.6, F4 - 0.34, IN)
      const zle = k(t, T(3, 'co') - 0.04, T(3, 'co') + 0.1) > 0.5
      return (
        <>
          <Pasmo id="w3a" cy={1290} R={1010} u={k(t, PA3[0], PA3[0] + 0.42, OUT)} wy={wy} T={[{ tx: 'router  ', kol: SZARY, w: 550 }, { tx: NAZWA }, { tx: 'A' }]} />
          <Pasmo id="w3b" cy={1290} fi={0.74} rozm={86} R={826} u={k(t, PA3[1], PA3[1] + 0.42, OUT)} wy={wy} T={[{ tx: 'drukarka  ', kol: SZARY, w: 550 }, { tx: NAZWA }, { tx: 'a', kol: zle ? CZERW : TUSZ }]} zam={{ na: { tx: 'A', kol: ZIEL }, u: k(t, LIT - 0.04, LIT + 0.12) }} />
        </>
      )
    },
  })
  B.napis('nazwa sieci (ESSID)', PA3[0] + 0.2, T(3, 'co') - 0.12, { y: 34, rozm: 54 })
  B.napis('co do litery', T(3, 'co') - 0.02, F4 - 0.5, { y: 34, rozm: 54 })
  B.dz('uderzenie', F3 + 0.12, 0.9)
  B.dz('szum', F3 + 0.3, 0.6)
  B.dz('powietrze', T(3, 'szuka') + 0.1, 0.6)
  B.dz('wysun', PA3[0] + 0.12, 0.6)
  B.dz('wysun', PA3[1] + 0.12, 0.6)
  B.dz('klik', T(3, 'co'), 0.6)
  B.dz('klik', LIT, 1)

  // ═════ 4. Miga na żółto: sieć znaleziona, brak logowania; hasło i zabezpieczenia ═════
  B.ujecie({ od: F4, doo: F5 + 0.7, sc: fala(F4, LED(4), kam), poza: swY })
  B.napis('2  miga na żółto', F4 + 0.3, T(4, 'znalazła') - 0.02, { x: 1300, y: 880 })
  B.napis('sieć znaleziona', T(4, 'znalazła') + 0.1, T(4, 'nie') - 0.16)
  B.N.push({
    od: PA4[0],
    doo: F5 - 0.16,
    el: (t) => {
      const wy = k(t, F5 - 0.62, F5 - 0.36, IN)
      const krop = Math.floor(9 * k(t, PA4[1] + 0.2, PA4[1] + 0.7, (v) => v))
      return (
        <>
          <Pasmo id="w4a" cy={1270} R={1050} u={k(t, PA4[0], PA4[0] + 0.42, OUT)} wy={wy} T={[{ tx: 'sieć  ', kol: SZARY, w: 550 }, { tx: NAZWA + 'A' }]} />
          <Pasmo id="w4b" cy={1270} fi={0.66} R={876} u={k(t, PA4[1], PA4[1] + 0.42, OUT)} wy={wy} T={[{ tx: 'hasło  ', kol: SZARY, w: 550 }, { tx: '•'.repeat(Math.max(1, krop)) }, { tx: '•'.repeat(9 - Math.max(1, krop)), kol: 'transparent' }]} />
          <Pasmo id="w4c" R={702} u={k(t, PA4[2], PA4[2] + 0.42, OUT)} wy={wy} cy={1270} fi={0.82} rozm={78} T={[{ tx: 'zabezpieczenia  ', kol: SZARY, w: 550 }, { tx: 'WPA2' }]} />
        </>
      )
    },
  })
  B.dz('uderzenie', F4 + 0.12, 0.9)
  B.dz('powietrze', T(4, 'znalazła') + 0.3, 0.5)
  B.dz('uderzenie', T(4, 'nie') + 0.04, 0.8)
  PA4.forEach((t) => B.dz('wysun', t + 0.12, 0.6))
  B.dz('klik', PA4[1] + 0.5, 0.5)

  // ═════ 5. Miga na zielono: słaby sygnał; bliżej routera, antena do oporu ═════
  B.ujecie({ od: F5, doo: F6 + 0.7, sc: fala(F5, LED(4), kam), poza: swZ })
  B.napis('3  miga na zielono', F5 + 0.3, T(5, 'połączona') - 0.06, { x: 1300, y: 880 })
  B.napis('połączona', T(5, 'połączona') + 0.08, T(5, 'sygnał') - 0.14)
  B.napis('bliżej routera', T(5, 'bliżej') - 0.04, AN + 0.16)
  const routerL = (): V3 => [ANT_R[0] - PX, ANT_R[1], ANT_R[2]]
  B.ujecie({ od: AN, doo: F6 + 0.7, sc: fala(AN, routerL(), kam, 0.52), poza: swiat('z', kamA) })
  B.napis('antena do oporu', DOK + 0.1, F6 + 0.06, { x: 1440 })
  B.dz('uderzenie', F5 + 0.12, 0.9)
  B.dz('uderzenie', T(5, 'sygnał') + 0.02, 0.8)
  B.dz('wysun', JED + 0.4, 0.9)
  B.dz('szum', DOK + 0.02, 0.5)
  B.dz('pokretlo', DOK + 0.34, 0.8)
  B.dz('pokretlo', DOK + 0.66, 0.7)
  B.dz('klik', DOB, 1)

  // ═════ 6. Program Zebry na komputerze, kabel USB ═════
  B.ujecie({ od: F6, sc: fala(F6, [-200, 760], kam, 0.6), poza: swJ })
  B.napis('sieć i hasło z komputera', T(6, 'sieć') + 0.2, T(6, 'programem') - 0.12)
  B.napis('Zebra Setup Utilities', T(6, 'programem') - 0.02, QU[0] - 0.08)
  const pocz = M.p(1180, 940)
  B.N.push({ od: T(6, 'z') - 0.1, doo: QU[0] + 0.3, poza: swJ, el: (t, c) => { const u = k(t, T(6, 'z'), KLW - 0.14, IO); const q = M.srodek(ZSU, LACZNOSC); return <Kursor t={t} od={T(6, 'z') - 0.1} doo={QU[0] + 0.26} kadr={c} p={[lerp(pocz[0], q[0], u), lerp(pocz[1], q[1], u), q[2]]} klik={[KLW]} /> } })
  B.N.push({ od: T(6, 'programem'), doo: QU[0] + 0.3, poza: swJ, el: (t, c) => <Obwod t={t} od={T(6, 'programem') + 0.1} doo={QU[0] + 0.26} kadr={c} P={M.rogi(ZSU, LACZNOSC)} ods={8} /> })
  B.dz('szum', F6 + 0.2, 0.7)
  B.dz('wysun', F6 + 0.4, 0.5)
  B.dz('klik', KLW, 1)

  /** ćwiartka w rogu kadru z drugim ujęciem; str = 1 prawy dolny róg, -1 lewy dolny; brzeg to łuk zwężony na końcach */
  const cwiartka = (a: number, b: number, str: 1 | -1, r0: number, poza: Poza, kol = TUSZ) => {
    const x0 = str > 0 ? 1920 : 0
    const R = (t: number) => r0 * k(t, a, a + 0.42, OUT) * (1 - k(t, b - 0.3, b, IN))
    const p: Poza = (d, t) => {
      const w = poza(d, t)
      return { ...w, kadr: wPunkt(w.kadr, x0 - str * r0 * 0.41, 1080 - r0 * 0.41) }
    }
    B.ujecie({ od: a, doo: b, sc: (t) => { const r = R(t); return r < 1 ? NIC : `M${x0} 1080L${(x0 - str * r).toFixed(1)} 1080A${r.toFixed(1)} ${r.toFixed(1)} 0 0 ${str > 0 ? 1 : 0} ${x0} ${(1080 - r).toFixed(1)}Z` }, poza: p })
    B.N.push({ od: a, doo: b, el: (t) => <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>{R(t) > 10 && <path d={polksiezyc(x0, 1080, R(t) + 8, 58, str > 0 ? (3 * Math.PI) / 4 : Math.PI / 4, 0.9)} fill={kol} />}</svg> })
    B.dz('wysun', a + 0.14, 0.6)
    return p
  }
  cwiartka(QU[0], QU[1], 1, 850, (d, t) => {
    stan(d, t, 'j')
    const c = lot(t, [{ t: QU[0], az: -138, el: 10, d: 27, cel: [US[0], US[1] - 0.2, US[2] - 2], fov: 28 }, { t: QU[1], az: -150, el: 8, d: 23, cel: [US[0], US[1], US[2] - 1.4], fov: 28 }], { dryf: 0.2 })
    return { kadr: c, ust: jasno(cien(c)) }
  })
  B.napis('na ten czas kabel USB', T(6, 'na') - 0.04, QU[1] - 0.1)
  B.dz('wtyczka', USI, 1)

  // ═════ 7. Reset sieci; bez niego zostają stare dane ═════
  if (Z230) {
    const a = T(7, 'po') + 0.06
    const KRO: KrokMenu[] = [
      { t: a, kl: KL.lewy, lcd: { menu: 0 } },
      { t: a + 0.18, kl: KL.wPrawo, lcd: { menu: 1 } },
      { t: a + 0.34, kl: KL.wPrawo, lcd: { menu: 2 } },
      { t: a + 0.54, kl: KL.ok, lcd: { ...poz('IP ADDRESS', '192.168.001.045'), prawy: 'NEXT' } },
      ...([poz('SUBNET MASK', '255.255.255.000'), poz('GATEWAY', '192.168.001.001'), poz('IP PROTOCOL', 'ALL'), poz('ACTIVE PRINT SERVER', 'WIRELESS'), { a: 'MAC ADDRESS', b: '00:07:4D:2A:6C:18' }, { a: 'ESSID', b: 'Magazyn-A' }, { a: 'RESET NETWORK', b: ' ', prawy: 'RESET' }].map((lcd, i) => ({ t: a + 0.7 + i * 0.08, kl: KL.wPrawo, lcd })) as KrokMenu[]),
      { t: RES, kl: KL.prawy, lcd: { a: 'RESET NETWORK', b: ' ', prawy: 'RESET' } },
    ]
    const m = menu200(B, { a: MA, b: MB, doo: MB + 0.52, kroki: KRO, st: ['g', null, null, null, null], start: { b: 'V72.20.25Z' }, w: 820, x: 90 })
    const uj = B.U[B.U.length - 1]
    const wej = fala(MA, [2120, 760], kam, 0.52)
    // odrobinę dalej niż gotowy kadr menu: diody nad ekranem i podpisy pod przyciskami mieszczą się w całości
    const dal = (c: Kadr): Kadr => ({ ...c, poz: c.poz.map((q, i) => c.cel[i] + (q - c.cel[i]) * 1.08) as V3 })
    const wyj = fala(0, LED(4), (t) => dal(m.kadr(t)), 0.52)
    const p0 = uj.poza
    const p1: Poza = (d, t) => {
      stan(d, t, 'j')
      const z = p0(d, t)
      panel(d, ['g', null, null, null, t < RES + 0.1 ? mig(t, 'r', F3) : null])
      return { ...z, kadr: dal(z.kadr) }
    }
    uj.poza = p1
    // powiększony ekran rusza z panelu dopiero, gdy przejście odsłoni panel: wcześniej wisiałby nad poprzednią sceną
    const lc = B.N.find((q) => q.poza === p0)
    if (lc) {
      const [a0, a1, b1, el0] = [MA + 0.06, MA + 0.2, MA + 0.62, lc.el]
      lc.od = a1
      lc.el = (t, c) => el0(t < b1 ? a0 + ((b1 - a0) * (t - a1)) / (b1 - a1) : t, c)
    }
    for (const q of [...B.N, ...B.R]) if (q.poza === p0) q.poza = p1
    uj.sc = (t) => (t < MB ? wej(t) : wyj(Math.max(0, MB + 0.52 - t)))
    B.napis('NETWORK', T(7, 'każdej') + 0.3, T(7, 'reset') - 0.08, { x: 500, y: 142, rozm: 54 })
    B.napis('RESET NETWORK', T(7, 'reset') - 0.02, MB - 0.02, { x: 500, y: 142, rozm: 54 })
    B.dz('uderzenie', RES + 0.06, 0.8)
  } else {
    cwiartka(QW[0], QW[1], -1, 850, (d, t) => {
      stan(d, t, 'j')
      const c = lot(t, [{ t: QW[0], az: -150, el: 8, d: 27, cel: WY, fov: 28 }, { t: OFF, az: -157, el: 7, d: 21, cel: WY, fov: 28 }, { t: QW[1], az: -165, el: 6, d: 19, cel: WY, fov: 28 }], { dryf: 0.2 })
      return { kadr: c, ust: jasno({ klucz: [-18, 34, -46], cienR: 12, cienCel: WY }) }
    })
    cwiartka(QW[0] + 0.08, QW[1] + 0.06, 1, 850, (d, t) => {
      stan(d, t, 'j')
      const c = lot(t, [{ t: QW[0], az: -8, el: 5, d: 23, cel: [LED(2)[0] + 0.25, LED(2)[1] - 1.3, LED(2)[2]], fov: 28 }, { t: QW[1], az: 3, el: 5, d: 21.5, cel: [LED(2)[0] + 0.25, LED(2)[1] - 1.3, LED(2)[2]], fov: 28 }], { dryf: 0.2 })
      return { kadr: c, ust: jasno(cien(c)) }
    })
    B.napis('reset sieci', T(7, 'zrób') - 0.02, QW[1] - 0.04)
    B.dz('przelacznik', OFF, 1)
    B.dz('przelacznik', ON, 1)
    B.dz('prad', ON + 0.12, 0.4)
  }
  B.N.push({
    od: PA7,
    doo: MOC - 0.3,
    el: (t) => <Pasmo id="w7a" cy={1290} R={940} u={k(t, PA7, PA7 + 0.42, OUT)} wy={k(t, MOC - 0.6, MOC - 0.34, IN)} T={[{ tx: 'stare dane  ', kol: SZARY, w: 550 }, { tx: NAZWA }, { tx: 'a', kol: t >= NOW ? CZERW : TUSZ }]} />,
  })
  B.napis('bez resetu stare dane', T(7, 'pamięta') - 0.2, MOC - 0.5, { y: 34, rozm: 54 })
  B.dz('wysun', PA7 + 0.12, 0.6)
  B.dz('uderzenie', NOW + 0.04, 0.7)

  // ═════ 8. NETWORK świeci na zielono bez migania ═════
  B.ujecie({ od: MOC, doo: F9 + 0.7, sc: fala(MOC, LED(4), kam), poza: swG })
  B.napis('NETWORK już nie miga', T(8, 'zielono') + 0.04, T(8, 'miga') + 0.06, { x: 1300, y: 880 })
  B.dz('lampka', MOC - 0.02, 1)
  B.dz('uderzenie', MOC + 0.12, 0.9)
  B.dz('szum', T(8, 'miga') + 0.2, 0.6)
  B.dz('uderzenie', got, 1)

  // ═════ 9. Czerwona bez przerwy: karta Wi-Fi ═════
  B.ujecie({ od: F9, sc: fala(F9, LED(4), kam), poza: swR })
  B.napis('czerwona bez przerwy', T(9, 'czerwono') + 0.12, KA9 - 0.02, { x: 1300, y: 880 })
  B.ujecie({ od: KA9, sc: fala(KA9, LED(4), kam, 0.5), poza: swiat('r', kamT) })
  B.napis('karta Wi-Fi', KAR + 0.1, zgl - 0.14, { x: 1440 })
  const karta: V3[] = [[-6.4, 27.1, ANT[2]], [-10.3, 27.1, ANT[2]], [-10.3, 17.4, ANT[2]], [-6.4, 17.4, ANT[2]]]
  B.N.push({ od: KAR + 0.3, doo: zgl + 0.1, poza: swiat('r', kamT), el: (t, c) => <Obwod t={t} od={KAR + 0.36} doo={zgl + 0.06} kadr={c} P={karta} kol={BIEL} ods={10} /> })
  B.dz('lampka', F9, 0.9)
  B.dz('uderzenie', F9 + 0.12, 0.9)
  B.dz('szum', KAR + 0.02, 0.6)
  B.dz('uderzenie', T(9, 'uszkodzona'), 0.7)

  const kon = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, {
    ...kon,
    p: ANT,
    diody: ['g', null, null, null, 'g'],
    // antena składa się w bok, zanim wejdą napisy: pionowa zasłaniałaby „Link masz w opisie”
    reszta: (d, t) => {
      const A = d.op.antenaWifi
      A.visible = true
      A.position.set(ANT[0], ANT[1], ANT[2] - 0.08)
      A.rotation.z = (-Math.PI / 2) * k(t, zgl + 0.2, kon.ad - 0.1, IO)
    },
  })
  const u = B.U[B.U.length - 1]
  u.krag = undefined
  u.sc = fala(u.od, ANT, kamT, 0.5)
  return kon
}

export const Zt220Wifi = utworzFilm('ZT220', film, ['zsu-wybrana-zt220'])
export const Zt230Wifi = utworzFilm('ZT230', film, ['zsu-wybrana-zt230'])
