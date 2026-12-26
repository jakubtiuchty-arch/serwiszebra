import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { rysujDotyk, type StanDotyku } from './ekrany'
import type { DrukarkaFilm } from './film'
import { Obwod } from './kableNakladki'
import type { Poza } from './Zasoby'
import { ZIEL, ZOLTE, haslo, kl, nazwaNaStart, oknoSlowa, scenaKoncowa, stan, swiatlo, trzymaj, utworzFilm, zalane, type Budowa, type Koniec, type Sprzet } from './Zestaw'

// Ekran dotykowy nie reaguje na palec (ZD621d, ZD621t).
// Motyw: dwa znaki. Żółty krąg to palec, niebieski punkt z falami to miejsce, w którym ekran odczytał dotyk. Na początku fal nie ma wcale,
// po włączeniu biją obok palca, przy kalibracji schodzą się do krzyżyka, na końcu oba znaki są jednym punktem.
// Te same fale otwierają kolejne sceny. Instrukcja ZD621: System > Settings > Screen Calibration, „Touch each crosshair to calibrate the screen.”

export const NIEB = '#1F86D9'
const PELNE: React.CSSProperties = { position: 'absolute', left: 0, top: 0 }

// ───────────────────────── geometria ekranu ─────────────────────────

const [EW, EH] = [482, 272]
export const w3 = (a: V3, b: V3, x: number): V3 => [a[0] + b[0] * x, a[1] + b[1] * x, a[2] + b[2] * x]
const roz = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const jed = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l] }
/** układ ekranu: gora = w stronę diod, nor = od panelu do oka; e(u, v, h) = punkt ekranu w pikselach 482 × 272 */
export const uklad = (H: Sprzet) => {
  const [A, Bp, , D] = H.EKR.rogi
  const [vx, vy] = [roz(Bp, A), roz(D, A)]
  const gora = jed(roz(A, D))
  const nor: V3 = jed([0, -gora[2], gora[1]].map((q) => q * (gora[2] > 0 ? 1 : 1)) as V3)
  const n: V3 = nor[1] < 0 ? [0, -nor[1], -nor[2]] : nor
  return { gora, nor: n, e: (u: number, v: number, h = 0.04): V3 => w3(w3(w3(A, vx, u / EW), vy, v / EH), n, h), pion: Math.hypot(...vy) }
}
type Uk = ReturnType<typeof uklad>

// ───────────────────────── ekrany: przyciśnięte pola i kalibracja ─────────────────────────

export type C = CanvasRenderingContext2D
export type Pole = [number, number, number, number]
export const MENU: Pole = [274, 88.6, 482, 148.4]
const WIZ: Pole = [274, 149.8, 482, 209.8]
const SHO: Pole = [274, 211.2, 482, 272]
export const sr = (p: Pole): [number, number] => [(p[0] + p[2]) / 2, (p[1] + p[3]) / 2]
export type Ekr = { kl: string; rys: (c: C) => void }
const PRZ = 3
/** pole przyciśnięte: tło żółte, napisy ciemne, tak jak na drukarce */
export const wcisniete = (s: StanDotyku, p: Pole): Ekr => ({
  kl: `${JSON.stringify(s)}|${p.join(',')}`,
  rys: (c) => {
    rysujDotyk(c, s)
    const [x, y, w, h] = [p[0] * PRZ, Math.ceil(p[1] * PRZ), (p[2] - p[0]) * PRZ, Math.floor((p[3] - p[1]) * PRZ)]
    const I = c.getImageData(x, y, w, h)
    const [zr, zg, zb] = [0xf5, 0xd5, 0x47]
    for (let i = 0; i < I.data.length; i += 4) {
      const l = clamp01(((I.data[i] + I.data[i + 1] + I.data[i + 2]) / 765 - 0.137) / 0.8)
      I.data[i] = lerp(zr, 27, l)
      I.data[i + 1] = lerp(zg, 27, l)
      I.data[i + 2] = lerp(zb, 27, l)
    }
    c.putImageData(I, x, y)
  },
})
export const zwykly = (s: StanDotyku): Ekr => ({ kl: JSON.stringify(s), rys: (c) => rysujDotyk(c, s) })
/** ekran kalibracji: sam krzyżyk do dotknięcia */
const KRZ: [number, number][] = [[52, 46], [430, 46], [430, 226], [52, 226], [241, 136]]
const kalib = (i: number): Ekr => ({
  kl: `kal${i}`,
  rys: (c) => {
    c.fillStyle = '#101214'
    c.fillRect(0, 0, EW, EH)
    const [x, y] = KRZ[i]
    c.strokeStyle = '#FFFFFF'
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(x - 19, y); c.lineTo(x + 19, y); c.moveTo(x, y - 19); c.lineTo(x, y + 19)
    c.stroke()
    c.beginPath(); c.arc(x, y, 10, 0, 7); c.stroke()
  },
})
const CZERN: Ekr = { kl: 'czern', rys: (c) => rysujDotyk(c, { e: 'czern' }) }
const DOM = zwykly({ e: 'home' })
// ostatnio używane obrazy ekranu; starsze zwalniają pamięć karty
const TEKS = new Map<string, THREE.CanvasTexture>()
const pamietaj = (kl: string, zrob: () => THREE.CanvasTexture) => {
  const t = TEKS.get(kl) ?? zrob()
  TEKS.delete(kl)
  TEKS.set(kl, t)
  if (TEKS.size > 16) { const [a, b] = TEKS.entries().next().value!; b.dispose(); TEKS.delete(a) }
  return t
}
const teks = (e: Ekr) => pamietaj(e.kl, () => {
  const q = plotno(EW * PRZ, EH * PRZ)
  const c = q.getContext('2d', { willReadFrequently: true })!
  c.scale(PRZ, PRZ)
  e.rys(c)
  return tekstura(q) as THREE.CanvasTexture
})
const miks = (a: Ekr, b: Ekr, x: number) => {
  const q = Math.round(clamp01(x) * 6) / 6
  if (q <= 0) return teks(a)
  if (q >= 1) return teks(b)
  return pamietaj(`${a.kl}>${b.kl}|${q}`, () => {
    const p = plotno(EW * PRZ, EH * PRZ)
    const c = p.getContext('2d')!
    c.drawImage(teks(a).image as HTMLCanvasElement, 0, 0)
    c.globalAlpha = q
    c.drawImage(teks(b).image as HTMLCanvasElement, 0, 0)
    return tekstura(p) as THREE.CanvasTexture
  })
}
/** ekrany po kolei: [od kiedy, ekran]; przejście 0,14 s; moc = zasilanie 0..1; wołać po stan() */
export const pokaz = (d: DrukarkaFilm, t: number, L: [number, Ekr][], moc = 1) => {
  let i = 0
  while (i + 1 < L.length && t >= L[i + 1][0]) i++
  const m = (d as unknown as { ekranM: THREE.MeshPhysicalMaterial | null }).ekranM
  if (!m) return
  m.emissiveMap = i ? miks(L[i - 1][1], L[i][1], k(t, L[i][0], L[i][0] + 0.14, (v) => v)) : teks(L[0][1])
  m.emissiveIntensity = 0.8 * moc
}

// ───────────────────────── brud, ściereczka, wyjęty ekran ─────────────────────────

const los = (x: number) => { const v = Math.sin(x * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v) }
const brudT = () => {
  const s = 4
  const q = plotno(EW * s, EH * s)
  const c = q.getContext('2d')!
  c.scale(s, s)
  // odciski palców: łuki linii papilarnych
  const odcisk = (x: number, y: number, r: number, a: number, m: number) => {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    c.scale(0.74, 1)
    const g = c.createRadialGradient(0, 0, 2, 0, 0, r)
    g.addColorStop(0, `rgba(214,222,228,${0.42 * m})`)
    g.addColorStop(0.8, `rgba(214,222,228,${0.26 * m})`)
    g.addColorStop(1, 'rgba(214,222,228,0)')
    c.fillStyle = g
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill()
    c.strokeStyle = `rgba(244,248,250,${0.62 * m})`
    c.lineWidth = 1.5
    for (let i = 3; i < r - 3; i += 3.6) { c.beginPath(); c.arc(0, 4 - i * 0.18, i, Math.PI * (0.06 + 0.1 * los(i)), Math.PI * (1.94 - 0.1 * los(i + 9))); c.stroke() }
    c.restore()
  }
  odcisk(104, 66, 33, -0.4, 1); odcisk(332, 74, 35, 0.5, 1); odcisk(214, 118, 29, 0.1, 0.9)
  odcisk(120, 196, 36, 0.3, 1); odcisk(404, 214, 31, -0.5, 0.95); odcisk(428, 128, 26, 0.2, 0.8); odcisk(258, 226, 25, -0.2, 0.8)
  // zacieki
  for (let i = 0; i < 9; i++) {
    c.strokeStyle = `rgba(206,196,176,${0.16 + 0.2 * los(i)})`
    c.lineWidth = 5 + 12 * los(i + 3)
    c.lineCap = 'round'
    c.beginPath()
    const [x, y] = [30 + 420 * los(i * 2.3), 20 + 230 * los(i * 3.7)]
    c.moveTo(x, y); c.quadraticCurveTo(x + 40, y + 12 * los(i), x + 60 + 60 * los(i + 5), y + 26 * (los(i + 1) - 0.5)); c.stroke()
  }
  // krople
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [24 + 434 * los(i * 1.9 + 40), 18 + 238 * los(i * 2.7 + 11), 3.4 + 7.4 * los(i * 5.3) ** 1.6]
    c.fillStyle = 'rgba(8,16,24,.36)'
    c.beginPath(); c.ellipse(x + r * 0.16, y + r * 0.24, r * 1.08, r, 0, 0, 7); c.fill()
    const g = c.createLinearGradient(x - r, y - r, x + r, y + r)
    g.addColorStop(0, 'rgba(120,160,190,.55)'); g.addColorStop(1, 'rgba(228,242,250,.85)')
    c.fillStyle = g
    c.beginPath(); c.ellipse(x, y, r, r * 0.94, 0, 0, 7); c.fill()
    c.fillStyle = 'rgba(255,255,255,.95)'
    c.beginPath(); c.arc(x - r * 0.36, y - r * 0.36, r * 0.24, 0, 7); c.fill()
  }
  return tekstura(q)
}
const PASY = [[0, 100], [100, 186], [186, 272]] as const // trzy przejazdy ściereczki
type Rekw = { brud: THREE.Mesh[]; szm: THREE.Group; ekr: THREE.Group; dol: THREE.Mesh; tas: THREE.Mesh }
const REKW = new WeakMap<DrukarkaFilm, Rekw>()
const rekwizyty = (d: DrukarkaFilm, H: Sprzet): Rekw => {
  const j = REKW.get(d)
  if (j) return j
  const U = uklad(H)
  const nt = brudT()
  const brud = PASY.map(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3))
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(8), 2))
    g.setIndex([0, 2, 1, 1, 2, 3])
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: nt, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
    m.frustumCulled = false
    m.renderOrder = 3
    d.g.add(m)
    return m
  })
  const baza = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...U.gora), new THREE.Vector3(...U.nor))
  const grupa = () => { const g = new THREE.Group(); g.quaternion.setFromRotationMatrix(baza); d.g.add(g); return g }
  // ściereczka: pofałdowana tkanina z obszyciem, brzegi leżą na ekranie
  const szm = grupa()
  {
    const [tw, th] = [5.6, 4.5]
    const tk = plotno(1120, 900)
    const c = tk.getContext('2d')!
    c.fillStyle = '#FFFFFF'
    c.fillRect(0, 0, 1120, 900)
    for (let i = 0; i < 140; i++) for (let y = 0; y < 113; y++) if ((i + y) % 2) { c.fillStyle = 'rgba(16,40,66,.13)'; c.fillRect(i * 8, y * 8, 8, 8) }
    c.strokeStyle = 'rgba(255,255,255,.85)'
    c.lineWidth = 7
    c.setLineDash([22, 13])
    c.strokeRect(48, 48, 1024, 804)
    const [nx, ny] = [84, 68]
    const g = new THREE.PlaneGeometry(tw, th, nx, ny)
    const P = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < P.count; i++) {
      const [x, y] = [P.getX(i), P.getY(i)]
      const [a, b] = [Math.abs(x) / (tw / 2), Math.abs(y) / (th / 2)]
      // zaokrąglone rogi, falujący brzeg, fałdy zbiegające się pod palcami (nieco nad środkiem)
      const q = 1 - 0.09 * (a * b) ** 3
      const r2 = Math.hypot(x * 0.8, (y - 0.4) * 1.05)
      const an = Math.atan2(y - 0.4, x)
      const brz = clamp01((1 - Math.max(a, b)) / 0.16)
      const fal = 0.2 * Math.sin(an * 7 + 0.7) * clamp01(r2 / 1.5) + 0.09 * Math.sin(an * 13 + 2) * clamp01((r2 - 0.8) / 1.4)
      const kop = 0.5 * Math.exp(-((r2 / 1.35) ** 2)) + 0.12 * Math.sin(x * 2.3 + y * 1.4)
      P.setXYZ(i, x * q + 0.06 * Math.sin(y * 3.1 + 0.6), y * q + 0.07 * Math.sin(x * 2.7), 0.1 + (0.34 + fal + kop) * (0.12 + 0.88 * IO(brz)))
    }
    g.computeVertexNormals()
    const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: '#2468A8', map: tekstura(tk), roughness: 0.96, side: THREE.DoubleSide }))
    m.castShadow = m.receiveShadow = true
    szm.add(m)
  }
  // wyjęty ekran: szkło z ramką; w panelu zostaje ciemne wgłębienie i taśma połączeniowa
  const [ex, ey] = [H.EKR.rogi[1][0] - H.EKR.rogi[0][0], U.pion]
  const ekr = grupa()
  {
    const sz = new THREE.Mesh(new RoundedBoxGeometry(ex + 0.5, ey + 0.5, 0.42, 4, 0.14), new THREE.MeshPhysicalMaterial({ color: '#16191C', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }))
    sz.castShadow = true
    ekr.add(sz)
    const o = new THREE.Mesh(new THREE.PlaneGeometry(ex, ey), new THREE.MeshPhysicalMaterial({ color: '#050607', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 }))
    o.position.z = 0.215
    ekr.add(o)
  }
  const dolG = grupa()
  dolG.position.set(...w3(H.EKR.sr, U.nor, 0.03))
  const dol = new THREE.Mesh(new THREE.PlaneGeometry(ex + 0.3, ey + 0.3), new THREE.MeshPhysicalMaterial({ color: '#2B3035', roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))
  dol.receiveShadow = true
  dolG.add(dol)
  const tas = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1, 1, 24), new THREE.MeshPhysicalMaterial({ color: '#D98A2B', roughness: 0.5, side: THREE.DoubleSide }))
  tas.castShadow = true
  dolG.add(tas)
  const q: Rekw = { brud, szm, ekr, dol: dolG as unknown as THREE.Mesh, tas }
  const zeruj = () => { brud.forEach((m) => (m.visible = false)); szm.visible = ekr.visible = dolG.visible = false }
  zeruj()
  d.poZeruj.push(zeruj)
  REKW.set(d, q)
  return q
}
/** brud na ekranie; W[i] = jaka część pasa i jest już wytarta (0..1), pas środkowy wycierany od prawej */
const brudny = (d: DrukarkaFilm, H: Sprzet, W: number[]) => {
  const U = uklad(H)
  rekwizyty(d, H).brud.forEach((m, i) => {
    const w = W[i]
    m.visible = w < 0.995
    if (!m.visible) return
    const [v0, v1] = PASY[i]
    const [u0, u1] = i === 1 ? [0, EW * (1 - w)] : [EW * w, EW]
    const P = m.geometry.attributes.position as THREE.BufferAttribute
    const V = m.geometry.attributes.uv as THREE.BufferAttribute
    ;[v0, v1].forEach((v, a) => [u0, u1].forEach((u, b) => {
      P.setXYZ(2 * a + b, ...U.e(u, v, 0.035))
      V.setXY(2 * a + b, u / EW, 1 - v / EH)
    }))
    P.needsUpdate = V.needsUpdate = true
  })
}
/** ściereczka: środek w punkcie ekranu (u, v), h = cm nad szkłem */
const sciereczka = (d: DrukarkaFilm, H: Sprzet, u: number, v: number, h: number, ob = 0) => {
  const U = uklad(H)
  const { szm } = rekwizyty(d, H)
  szm.visible = true
  // nad przyciskami z prawej i nad ramką tkanina leży wyżej, żeby nic przez nią nie przebijało
  szm.position.set(...U.e(u, v, h + 0.1 + 0.3 * IO(clamp01((u - EW + 190) / 130))))
  const q = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...U.gora), new THREE.Vector3(...U.nor))
  szm.quaternion.setFromRotationMatrix(q)
  szm.rotateZ(ob)
}
/** ekran wyjęty z panelu na h cm, pochylony do kamery o kat stopni */
const wyjety = (d: DrukarkaFilm, H: Sprzet, h: number, kat: number) => {
  const U = uklad(H)
  const { ekr, dol, tas } = rekwizyty(d, H)
  ekr.visible = dol.visible = h > 0.001
  ekr.position.set(...w3(w3(H.EKR.sr, U.nor, h - 0.12), U.gora, h * 0.42))
  ekr.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...U.gora), new THREE.Vector3(...U.nor)))
  ekr.rotateX((kat * Math.PI) / 180)
  // taśma od środka wgłębienia do dolnej krawędzi ekranu
  const P = tas.geometry.attributes.position as THREE.BufferAttribute
  const a = (kat * Math.PI) / 180
  const kon: [number, number] = [h * 0.42 - 2.2 * Math.cos(a), h - 0.35 - 2.2 * Math.sin(a)]
  for (let i = 0; i <= 24; i++) {
    const x = i / 24
    const y = lerp(-0.6, kon[0], x) - 1.0 * Math.sin(Math.PI * x) * Math.min(1, h / 3)
    const z = lerp(0.02, kon[1], x ** 1.4)
    P.setXYZ(2 * i, -0.85, y, z)
    P.setXYZ(2 * i + 1, 0.85, y, z)
  }
  P.needsUpdate = true
  tas.geometry.computeVertexNormals()
}

// ───────────────────────── nakładki: palec i odczytany dotyk ─────────────────────────

export const Warstwa: React.FC<{ children: React.ReactNode; o?: number }> = ({ children, o = 1 }) => <svg width={1920} height={1080} style={{ ...PELNE, opacity: o }}>{children}</svg>
/** palec: żółty krąg; przy dotknięciu dociska się do ekranu */
export const Palec: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; p: (t: number) => V3; dot: number[]; sk?: number }> = ({ t, od, doo, kadr, p, dot, sk = 1 }) => {
  const [x, y] = naEkran(kadr, p(t))
  const n = dot.reduce((m, a) => Math.max(m, k(t, a - 0.14, a, IN) * (1 - k(t, a + 0.16, a + 0.38, OUT))), 0)
  const r = lerp(84, 60, n) * sk
  return (
    <Warstwa o={k(t, od, od + 0.14) * (1 - k(t, doo - 0.14, doo))}>
      <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
        <circle r={r + 7 * sk} fill="none" stroke="#FFFFFF" strokeWidth={6 * sk} />
        <circle r={r} fill={ZOLTE} fillOpacity={0.2 + 0.35 * n} stroke={TUSZ} strokeWidth={6 * sk} />
        <circle r={r - 9 * sk} fill="none" stroke={ZOLTE} strokeWidth={13 * sk} />
      </g>
    </Warstwa>
  )
}
/** odczytany dotyk: punkt i fale; brak = ekran nie odpowiada (szara kreskowana obwódka zapada się) */
export const Odczyt: React.FC<{ t: number; a: number; kadr: Kadr; p: V3; brak?: boolean; kol?: string; zostaje?: number; sk?: number }> = ({ t, a, kadr, p, brak, kol = NIEB, zostaje = 0.5, sk = 1 }) => {
  if (t < a) return null
  const [x, y] = naEkran(kadr, p)
  if (brak) {
    const u = k(t, a, a + 0.24, OUT)
    const w = k(t, a + 0.24, a + 0.5, IN)
    const r = (96 + 34 * u) * (1 - 0.8 * w) * sk
    return <Warstwa o={1 - k(t, a + 0.36, a + 0.5)}><circle cx={x} cy={y} r={r} fill="none" stroke="#93A1AB" strokeWidth={8 * sk} strokeDasharray={`${16 * sk} ${14 * sk}`} /></Warstwa>
  }
  const op = 1 - k(t, a + zostaje, a + zostaje + 0.18)
  return (
    <Warstwa>
      {[0, 0.13, 0.26].map((o, i) => {
        const u = k(t, a + o, a + o + 0.62, OUT)
        return u > 0 && u < 1 && <circle key={i} cx={x} cy={y} r={(24 + (190 - 34 * i) * u) * sk} fill="none" stroke={kol} strokeWidth={(12 - 8 * u) * sk} opacity={1 - u ** 2} />
      })}
      <circle cx={x} cy={y} r={27 * sk * k(t, a, a + 0.16, SPR)} fill={kol} stroke="#FFFFFF" strokeWidth={7 * sk} opacity={op} />
    </Warstwa>
  )
}
/** odległość między palcem a odczytem */
const Odstep: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; a: V3; b: V3; }> = ({ t, od, doo, kadr, a, b }) => {
  const [[x0, y0], [x1, y1]] = [naEkran(kadr, a), naEkran(kadr, b)]
  const l = Math.hypot(x1 - x0, y1 - y0)
  const u = k(t, od, od + 0.24, OUT)
  const [dx, dy] = [(x1 - x0) / l, (y1 - y0) / l]
  const [A, Bk] = [[x0 + dx * 66, y0 + dy * 66], [x0 + dx * lerp(66, l - 40, u), y0 + dy * lerp(66, l - 40, u)]]
  return (
    <Warstwa o={k(t, od, od + 0.08) * (1 - k(t, doo - 0.12, doo))}>
      {[['#FFFFFF', 22], [CZERW, 11]].map(([kol, w]) => <path key={kol} d={`M${A.map((v) => v.toFixed(1)).join(' ')}L${Bk.map((v) => v.toFixed(1)).join(' ')}M${(Bk[0] - dx * 26 - dy * 22).toFixed(1)} ${(Bk[1] - dy * 26 + dx * 22).toFixed(1)}L${Bk.map((v) => v.toFixed(1)).join(' ')}L${(Bk[0] - dx * 26 + dy * 22).toFixed(1)} ${(Bk[1] - dy * 26 - dx * 22).toFixed(1)}`} fill="none" stroke={kol as string} strokeWidth={w as number} strokeLinecap="round" strokeLinejoin="round" />)}
    </Warstwa>
  )
}
/** pięć sekund przytrzymania: fala na sekundę i licznik */
const Licznik: React.FC<{ t: number; od: number; a: number; b: number; doo: number; sek: number; kadr: Kadr; p: V3; x: number; y: number }> = ({ t, od, a, b, doo, sek, kadr, p, x, y }) => {
  const [px, py] = naEkran(kadr, p)
  const v = clamp01((t - a) / (b - a)) * sek
  const n = Math.min(sek, Math.floor(v + 0.001))
  const u = k(t, od, od + 0.24, SPR) * (1 - k(t, doo - 0.14, doo, IN))
  const f = v - Math.floor(v)
  return (
    <Warstwa>
      {Array.from({ length: sek }, (_, i) => {
        const w = clamp01((v - i) / 1.1)
        return w > 0 && w < 1 && <circle key={i} cx={px} cy={py} r={70 + 250 * OUT(w)} fill="none" stroke={ZOLTE} strokeWidth={13 - 9 * w} opacity={1 - w ** 2} />
      })}
      <g transform={`translate(${x} ${y}) scale(${u.toFixed(3)})`} fontFamily="InterHC, Inter, Arial, sans-serif" textAnchor="middle">
        <circle r={128} fill="#FFFFFF" />
        <circle r={104} fill="none" stroke="#D9E0E4" strokeWidth={18} />
        <circle r={104} fill="none" stroke={ZOLTE} strokeWidth={18} strokeLinecap="round" pathLength={1} strokeDasharray={`${(v / sek).toFixed(4)} 1.2`} transform="rotate(-90)" opacity={v > 0 ? 1 : 0} />
        <text y={26} fontSize={(n ? 1 + 0.12 * (1 - k(f, 0, 0.3)) : 1) * 76} fontWeight={800} fill={TUSZ}>{`${n} s`}</text>
      </g>
    </Warstwa>
  )
}

// ───────────────────────── film ─────────────────────────

const ekranNieReaguje = (B: Budowa): Koniec => {
  const { T, H } = B
  const { K, YG, GUZ, LEDY, EKR } = H
  const S = (n: number) => B.S(n)
  const [s2, s3, s4, s6, s7, s8, s9] = [2, 3, 4, 6, 7, 8, 9].map(S)
  const U = uklad(H)
  const { e, gora } = U
  /** cały ekran w dolnej części kadru, u góry miejsce na podpis */
  const kE = (t: number, o: { az?: number; d?: number; wg?: number; x?: number; el?: number } = {}) => {
    const { az = -2, d = 17.9, wg = 1.2, x = 0, el = K.ekran.el - 3 } = o
    const c = w3(EKR.sr, gora, wg)
    return kl(t, K.ekran, { az, el, d, cel: [c[0] + x, c[1], c[2]] })
  }
  /** ekran z góry pod skosem: za drukarką widać kolor tła */
  const kTlo = (t: number, o: { az?: number; d?: number } = {}) => kl(t, K.ekran, { az: 0, d: 29, ...o, el: 47, cel: w3(EKR.sr, gora, 0.9) })
  /** scena otwiera się kołem z punktu p, przed jego krawędzią biegną fale */
  const fala = (a: number, p: V3, poza: Poza, pod: (t: number) => Kadr, kol = '#FFFFFF', dl = 0.46, doo?: number) => {
    B.ujecie({ od: a, doo, krag: { p, dl }, poza })
    B.N.push({
      od: a, doo: a + dl,
      el: (t) => {
        const [x, y] = naEkran(pod(t), p)
        const R = Math.max(...[0, 1920].flatMap((q) => [0, 1080].map((w) => Math.hypot(q - x, w - y))))
        const r = (z: number) => R * 1.02 * Easing.inOut(Easing.poly(2.4))(clamp01((t - a - z) / dl)) + 2
        return <Warstwa>{[[0, 16, 1], [0.05, 10, 0.75], [0.1, 6, 0.5]].map(([z, w, o]) => r(z) > 6 && <circle key={z} cx={x} cy={y} r={r(z)} fill="none" stroke={kol} strokeWidth={w} opacity={o} />)}</Warstwa>
      },
    })
  }

  // ═════ 1. Nazwa; palec dotyka trzech pól i nic się nie dzieje; czerwone zalanie, BRAK REAKCJI ═════
  const nz = nazwaNaStart(B, T(1, 'nie') - 0.1, { N: 1.5 })
  const NIE = T(1, 'nie') + 0.02
  const D1 = [nz.N + 0.94, nz.N + 1.6, NIE - 0.36]
  const P1 = [e(...sr(MENU)), e(...sr(WIZ)), e(136, 158)]
  const N2 = s2 - 0.04
  const k1: Kl[] = [
    ...nz.kad,
    kE(nz.N + 0.7, { az: -5, d: 20, wg: 1.45, el: K.ekran.el - 12 }),
    kE(NIE - 0.1, { az: 0, d: 19, wg: 1.7 }),
    kl(NIE + 0.66, K.przod, { az: -6, el: 15, dm: 1.42, cel: [0, YG * 0.74, 0] }),
    kl(N2 + 0.5, K.przod, { az: -2, el: 14, dm: 1.36, cel: [0, YG * 0.74, 0] }),
  ]
  const h1 = haslo({ tx: 'BRAK REAKCJI', ref: lot(N2, k1, { dryf: 0 }), szer: 0.82 })
  const f1 = (t: number) => bieg(t, 0.2, nz.N + 0.5, 6)
  const kam1 = (t: number) => lot(t, k1)
  const poza1 = (kol: string | null): Poza => (d, t) => {
    const c = kam1(t)
    stan(d, H, 'gotowa', t)
    pokaz(d, t, [[-1, DOM]])
    d.etykiety({ posuw: f1(t), wystaje: 0.4 + f1(t), druk: 'druk' })
    nz.rys(d, c, t)
    if (kol) h1(d, c, oknoSlowa(t, NIE + 0.42, N2 + 0.3), '#FFFFFF', { dy: -0.9 * (1 - k(t, NIE + 0.42, NIE + 0.68, OUT)) })
    return { kadr: c, ust: kol ? zalane(kol, c) : swiatlo(c) }
  }
  const p1 = poza1(null)
  B.ujecie({ od: 0, poza: p1 })
  fala(NIE, P1[2], poza1(CZERW), kam1, '#FFFFFF', 0.4)
  const pal1 = (t: number): V3 => w3(lerp3(lerp3(P1[0], P1[1], k(t, D1[0] + 0.3, D1[1] - 0.16, IOQ)), P1[2], k(t, D1[1] + 0.3, D1[2] - 0.14, IOQ)), U.nor, 0.1)
  B.N.push({ od: D1[0] - 0.5, doo: NIE + 0.1, poza: p1, el: (t, c) => <Palec t={t} od={D1[0] - 0.5} doo={NIE + 0.1} kadr={c} p={pal1} dot={D1} /> })
  D1.forEach((a, i) => {
    B.N.push({ od: a, doo: a + 0.5, poza: p1, el: (t, c) => <Odczyt t={t} a={a} kadr={c} p={P1[i]} brak /> })
    B.dz('dotyk', a, 0.9)
  })
  B.dz('druk', 0.2, 0.4, { dl: nz.N + 0.3 })
  B.dz('uderzenie', NIE + 0.02, 1)
  B.dz('uderzenie', NIE + 0.46, 0.8)

  // ═════ 2. Zbliżenie: odciski i krople; ściereczka wyciera ekran trzema przejazdami ═════
  const N3 = s3 + 0.08
  const PRZ2: [number, number][] = [[T(2, 'miękką') - 0.06, T(2, 'suchą') + 0.12], [T(2, 'suchą') + 0.24, T(2, 'ściereczką') + 0.36], [T(2, 'przeszkadzają') + 0.02, T(2, 'przeszkadzają') + 0.66]]
  const k2: Kl[] = [
    kE(N2, { az: -7, d: 18.9, wg: 1.6 }),
    kE(T(2, 'brud') - 0.1, { az: -2, d: 18, wg: 1.5 }),
    kE(PRZ2[2][0], { az: 1, d: 17.9, wg: 1.5 }),
    kE(N3 + 0.5, { az: 4, d: 18.6, wg: 1.6 }),
  ]
  const kam2 = (t: number) => lot(t, k2)
  const wyt = (t: number) => PRZ2.map(([a, b]) => clamp01((IO(clamp01((t - a) / (b - a))) * 1.24 - 0.12)))
  /** droga ściereczki: pas 1 w prawo, pas 2 w lewo, odsuwa się w dół, wraca na pas 3 */
  const szm = (t: number): { u: number; v: number; h: number; ob: number } => {
    const [Ł, Pr] = [-58, EW + 58]
    const v = PASY.map(([a, b]) => (a + b) / 2)
    const x = (i: number) => IO(clamp01((t - PRZ2[i][0]) / (PRZ2[i][1] - PRZ2[i][0])))
    const we = k(t, PRZ2[0][0] - 0.5, PRZ2[0][0], OUT)
    if (t < PRZ2[0][1] + 0.02) return { u: lerp(Ł - 40 * (1 - we), Pr, x(0)), v: v[0] - 10, h: 4 * (1 - we), ob: 0.1 - 0.2 * x(0) }
    if (t < PRZ2[1][1] + 0.02) { const z = k(t, PRZ2[0][1], PRZ2[1][0]); return { u: lerp(Pr, Ł, x(1)), v: lerp(v[0] - 10, v[1], z), h: 0, ob: lerp(-0.1, 0.1, x(1)) } }
    const od = k(t, PRZ2[1][1] + 0.02, PRZ2[1][1] + 0.4, IO)
    const po = k(t, PRZ2[2][1] + 0.02, PRZ2[2][1] + 0.5, IN)
    return { u: lerp(Ł - 150 * od * (1 - k(t, PRZ2[2][0] - 0.42, PRZ2[2][0], IO)), Pr + 230 * po, x(2)), v: lerp(v[1], v[2] + 6, od), h: 2 * po, ob: lerp(0.1, -0.12, x(2)) }
  }
  const poza2: Poza = (d, t) => {
    const c = kam2(t)
    stan(d, H, 'gotowa', t)
    pokaz(d, t, [[-1, DOM]])
    brudny(d, H, wyt(t))
    const q = szm(t)
    sciereczka(d, H, q.u, q.v, q.h, q.ob)
    return { kadr: c, ust: swiatlo(c) }
  }
  fala(N2, EKR.sr, poza2, kam1)
  B.napis('sucha, miękka ściereczka', T(2, 'przetrzyj') + 0.1, T(2, 'brud') - 0.06)
  B.podpis('brud', e(120, 200), T(2, 'brud') - 0.02, PRZ2[2][0] - 0.02, 210, 40)
  B.podpis('wilgoć', e(404, 236), T(2, 'wilgoć') - 0.04, PRZ2[2][0] - 0.02, -270, -50)
  PRZ2.forEach(([a], i) => B.dz('nasun', a, i ? 0.6 : 0.8))
  B.napis('czysty i suchy ekran', PRZ2[2][1] - 0.1, N3 + 0.04)

  // ═════ 3. Przycisk zasilania przez pięć sekund: fala na sekundę, ekran i diody gasną ═════
  const HOLD = T(3, 'przytrzymaj') + 0.06
  const REL = s4 - 0.12
  const N4 = T(4, 'sprawdź') - 0.16
  const ON = T(4, 'krótkim') + 0.2
  const WL = [ON + 0.12, ON + 0.72]
  const prad = (t: number) => 1 - k(t, REL - 0.02, REL + 0.14, (v) => v) + k(t, WL[0], WL[1], (v) => v)
  const cMoc = (dx: number, wg: number): V3 => { const c = w3(GUZ.moc, gora, wg); return [c[0] + dx, c[1], c[2]] }
  const k3: Kl[] = [
    kl(N3, K.panel, { az: -4, dm: 0.92 }),
    kl(HOLD - 0.06, K.panel, { az: -8, d: 18.4, cel: cMoc(3.4, 0.2) }),
    kl(REL, K.panel, { az: -4, d: 17.2, cel: cMoc(3.2, 0.2) }),
    kl(ON - 0.1, K.panel, { az: -1, d: 18.6, cel: cMoc(3.8, 0.1) }),
    kl(N4 + 0.5, K.panel, { az: 2, d: 21, cel: cMoc(5.4, 0) }),
  ]
  const kam3 = (t: number) => lot(t, k3)
  const poza3: Poza = (d, t) => {
    const c = kam3(t)
    stan(d, H, 'gotowa', t, { moc: prad(t) })
    pokaz(d, t, [[-1, DOM]], prad(t))
    d.wcisnij('moc', Math.max(trzymaj(t, HOLD, REL), trzymaj(t, ON - 0.02, ON + 0.12)))
    return { kadr: c, ust: swiatlo(c) }
  }
  fala(N3, EKR.sr, poza3, kam2)
  B.napis('przycisk zasilania', T(3, 'przycisk') - 0.06, REL + 0.02, { x: 1180 })
  B.R.push({ i: 'moc', od: HOLD, doo: REL, poza: poza3 })
  B.N.push({ od: HOLD - 0.3, doo: REL + 0.5, poza: poza3, el: (t, c) => <Licznik t={t} od={HOLD - 0.3} a={HOLD} b={REL} doo={REL + 0.5} sek={5} kadr={c} p={GUZ.moc} x={1620} y={820} /> })
  B.dz('guziki', HOLD, 1)
  for (let i = 1; i <= 5; i++) B.dz('klik', lerp(HOLD, REL, i / 5), 0.4 + 0.06 * i)
  B.dz('przelacznik', REL, 0.9)
  B.napis('włącz krótkim naciśnięciem', T(4, 'włącz') + 0.02, N4 + 0.02, { x: 1180 })
  B.R.push({ i: 'moc', od: ON - 0.12, doo: ON + 0.16, poza: poza3 })
  B.dz('guziki', ON, 1)
  B.dz('lampka', WL[0] + 0.1, 0.8)

  // ═════ 4. Próba: palec na „Menu”, a ekran wciska „Wizards”; żółte zalanie, odczyt obok palca ═════
  const PR1 = T(4, 'jeszcze') + 0.1
  const REA = T(5, 'reaguje') + 0.02
  const PR2 = T(5, 'obok') + 0.08
  const N6 = s6 + 0.1
  const OBO: [number, number] = [-100, 62] // o tyle obok palca ekran odczytuje dotyk
  const WIER = (i: number): Pole => [12, 44.6 + i * 44, 242, 87.6 + i * 44]
  const WIZR = zwykly({ e: 'kreatory' })
  const L4: [number, Ekr][] = [[-1, DOM], [PR1 + 0.06, wcisniete({ e: 'home' }, WIZ)], [PR1 + 0.5, WIZR], [PR2 + 0.06, zwykly({ e: 'kreatory', traf: 2 })]]
  const k4: Kl[] = [
    kE(N4, { az: -4, d: 19.1, wg: 1.4 }),
    kE(REA - 0.1, { az: 0, d: 18.4, wg: 1.45 }),
    kTlo(REA + 0.66, { az: 5 }),
    kTlo(N6 + 0.4, { az: 10, d: 27.4 }),
  ]
  const kam4 = (t: number) => lot(t, k4)
  const poza4 = (kol: string | null): Poza => (d, t) => {
    const c = kam4(t)
    stan(d, H, 'gotowa', t)
    pokaz(d, t, L4)
    return { kadr: c, ust: kol ? zalane(kol, c) : swiatlo(c) }
  }
  const p4 = poza4(null)
  fala(N4, EKR.sr, p4, kam3)
  B.napis('próba po włączeniu', N4 + 0.22, REA - 0.02)
  const F4: [number, number][] = [[444, 114], [196, sr(WIER(1))[1]]]
  const f4 = F4.map(([u, v]) => e(u, v))
  const o4 = F4.map(([u, v]) => e(u + OBO[0], v + OBO[1]))
  B.N.push({ od: PR1 + 0.04, doo: REA, poza: p4, el: (t, c) => <Odczyt t={t} a={PR1 + 0.04} kadr={c} p={o4[0]} zostaje={2} /> })
  const p4z = poza4(ZOLTE)
  B.N.push({ od: PR2 + 0.04, doo: N6 + 0.3, poza: p4z, el: (t, c) => <Odczyt t={t} a={PR2 + 0.04} kadr={c} p={o4[1]} zostaje={9} sk={0.72} /> })
  B.N.push({ od: PR1 - 0.6, doo: N6 + 0.24, poza: p4z, el: (t, c) => <Palec t={t} od={PR1 - 0.6} doo={N6 + 0.24} kadr={c} p={(x) => w3(lerp3(f4[0], f4[1], k(x, REA + 0.1, PR2 - 0.2, IOQ)), U.nor, 0.1)} dot={[PR1, PR2]} sk={lerp(1, 0.72, k(t, REA, REA + 0.5))} /> })
  B.N.push({ od: PR2 + 0.34, doo: N6 + 0.2, poza: p4z, el: (t, c) => <Odstep t={t} od={PR2 + 0.34} doo={N6 + 0.2} kadr={c} a={f4[1]} b={o4[1]} /> })
  ;[PR1, PR2].forEach((a) => { B.dz('dotyk', a, 0.9); B.dz('klik', a + 0.06, 0.7) })
  fala(REA, o4[0], p4z, kam4, '#FFFFFF', 0.4)
  B.napis('odczyt obok palca', REA + 0.2, T(5, 'trzeba') - 0.08)
  B.napis('potrzebna kalibracja', T(5, 'trzeba') + 0.02, N6 + 0.02)
  B.dz('uderzenie', REA + 0.04, 0.8)

  // ═════ 6. Droga w menu: Menu, System, Screen Calibration ═════
  const ME = T(6, 'menu') + 0.12
  const SY = T(6, 'ustawienia') + 0.14
  const KA = T(6, 'kalibrację') + 0.06
  const N7 = s7 + 0.1
  const LIS = (i: number): Pole => [21, 44.5 + i * 44.2, 251, 87.9 + i * 44.2]
  const ZEB: Pole = [427.7, 0, 482, 54]
  const L6: [number, Ekr][] = [[-1, DOM], [ME + 0.04, wcisniete({ e: 'home' }, MENU)], [ME + 0.44, zwykly({ e: 'system' })], [KA + 0.04, zwykly({ e: 'system', traf: 2 })]]
  const k6: Kl[] = [
    kE(N6, { az: 5, d: 19.1, wg: 1.4 }),
    kE(SY, { az: 1, d: 18.5, wg: 1.45 }),
    kE(KA + 0.2, { az: -3, d: 18.4, wg: 1.45 }),
    kE(N7 + 0.5, { az: -5, d: 18.3, wg: 1.45 }),
  ]
  const kam6 = (t: number) => lot(t, k6)
  const poza6: Poza = (d, t) => {
    const c = kam6(t)
    stan(d, H, 'gotowa', t)
    pokaz(d, t, L6)
    return { kadr: c, ust: swiatlo(c) }
  }
  fala(N6, EKR.sr, poza6, kam4)
  B.napis('Menu', ME - 0.3, SY - 0.16)
  B.napis('System: ustawienia systemu', SY - 0.08, KA - 0.12)
  B.napis('Screen Calibration', KA - 0.04, N7 + 0.02)
  const o6: [number, V3][] = [[ME, e(...sr(MENU))], [SY, e(...sr(ZEB))], [KA, e(...sr(LIS(2)))]]
  o6.forEach(([a, p], i) => {
    B.N.push({ od: a, doo: a + 1.1, poza: poza6, el: (t, c) => <Odczyt t={t} a={a} kadr={c} p={p} zostaje={0.3} sk={i === 1 ? 0.7 : 1} /> })
    B.dz('dotyk', a, 0.9)
  })
  B.N.push({ od: SY - 0.06, doo: KA - 0.06, poza: poza6, el: (t, c) => <Obwod t={t} od={SY - 0.06} doo={KA - 0.06} kadr={c} P={[e(428, 1), e(481, 1), e(481, 53), e(428, 53)]} kol={NIEB} ods={5} /> })
  B.N.push({ od: KA + 0.14, doo: N7 + 0.1, poza: poza6, el: (t, c) => { const q = LIS(2); return <Obwod t={t} od={KA + 0.14} doo={N7 + 0.1} kadr={c} P={[e(q[0], q[1]), e(q[2], q[1]), e(q[2], q[3]), e(q[0], q[3])]} kol={NIEB} ods={5} /> } })

  // ═════ 7. Krzyżyki: z każdym dotknięciem odczyt podchodzi bliżej środka palca ═════
  const DK = [T(7, 'krzyżyki') + 0.42, T(7, 'dotknij') + 0.24, T(7, 'każdego') + 0.18, T(7, 'dokładnie') + 0.08, T(7, 'środku') + 0.14]
  const N8 = T(8, 'ekran') + 0.12
  const L7: [number, Ekr][] = [[-1, kalib(0)], ...DK.slice(0, 4).map((a, i): [number, Ekr] => [a + 0.14, kalib(i + 1)])]
  const k7: Kl[] = [
    kE(N7, { az: -4, d: 19, wg: 1.4 }),
    kE(DK[2], { az: 0, d: 18.5, wg: 1.45 }),
    kE(DK[4] - 0.1, { az: 2, d: 18.4, wg: 1.5 }),
    kE(N8 + 0.4, { az: 4, d: 18.3, wg: 1.5 }),
  ]
  const kam7 = (t: number) => lot(t, k7)
  const poza7: Poza = (d, t) => {
    const c = kam7(t)
    stan(d, H, 'gotowa', t)
    pokaz(d, t, L7)
    return { kadr: c, ust: swiatlo(c) }
  }
  fala(N7, e(...sr(LIS(2))), poza7, kam6)
  B.napis('dotknij każdego krzyżyka', N7 + 0.3, T(7, 'dokładnie') - 0.1)
  B.napis('dokładnie w środku', T(7, 'dokładnie') - 0.02, N8 + 0.02)
  const pK = KRZ.map(([u, v]) => e(u, v))
  const pal7 = (t: number): V3 => {
    let q = lerp3(e(-60, 300), pK[0], k(t, N7 + 0.34, DK[0] - 0.12, IOQ))
    for (let i = 1; i < 5; i++) q = lerp3(q, pK[i], k(t, DK[i - 1] + 0.16, DK[i] - 0.1, IOQ))
    return w3(q, U.nor, 0.1)
  }
  const BL = [46, 34, 22, 11, 0]
  DK.forEach((a, i) => {
    B.N.push({ od: a + 0.03, doo: a + 0.9, poza: poza7, el: (t, c) => <Odczyt t={t} a={a + 0.03} kadr={c} p={e(KRZ[i][0] + (KRZ[i][0] > 300 ? -0.3 : 0.3) * BL[i], KRZ[i][1] + (KRZ[i][1] > 150 ? -1 : 1) * BL[i])} zostaje={i === 4 ? 2 : 0.24} kol={i === 4 ? ZIEL : NIEB} sk={0.8} /> })
    B.dz('dotyk', a, 0.9)
    B.dz('klik', a + 0.04, 0.4 + 0.08 * i)
  })
  B.N.push({ od: N7 + 0.3, doo: N8 + 0.24, poza: poza7, el: (t, c) => <Palec t={t} od={N7 + 0.3} doo={N8 + 0.24} kadr={c} p={pal7} dot={DK} sk={0.9} /> })

  // ═════ 8. Zielone zalanie: oba znaki w jednym punkcie, „Menu” reaguje na dotyk w „Menu”; GOTOWE ═════
  const got = T(8, 'gotowe')
  const D8 = [N8 + 0.44, T(8, 'dotykasz') + 0.02]
  const N9 = s9 + 0.12
  const L8: [number, Ekr][] = [[-1, DOM], [D8[0] + 0.03, wcisniete({ e: 'home' }, MENU)], [D8[0] + 0.36, DOM], [D8[1] + 0.03, wcisniete({ e: 'home' }, WIZ)], [D8[1] + 0.36, WIZR]]
  const k8: Kl[] = [
    kTlo(N8, { az: -9, d: 31 }),
    kTlo(D8[1] + 0.2, { az: -2, d: 28.6 }),
    kl(got - 0.06, K.przod, { az: -5, el: 15, dm: 1.4, cel: [0, YG * 0.74, 0] }),
    kl(N9 + 0.5, K.przod, { az: -1, el: 14, dm: 1.36, cel: [0, YG * 0.74, 0] }),
  ]
  const kam8 = (t: number) => lot(t, k8)
  const h8 = haslo({ tx: 'GOTOWE', ref: lot(got, k8, { dryf: 0 }), szer: 0.7 })
  const poza8: Poza = (d, t) => {
    const c = kam8(t)
    stan(d, H, 'gotowa', t)
    pokaz(d, t, L8)
    h8(d, c, oknoSlowa(t, got - 0.08, N9 + 0.3), '#FFFFFF', { dy: -0.9 * (1 - k(t, got - 0.08, got + 0.16, OUT)) })
    return { kadr: c, ust: zalane(ZIEL, c) }
  }
  fala(N8, pK[4], poza8, kam7, '#FFFFFF', 0.4)
  B.napis('reaguje pod palcem', N8 + 0.2, D8[1] + 0.34)
  const P8 = [e(...sr(MENU)), e(...sr(WIZ))]
  D8.forEach((a, i) => {
    B.N.push({ od: a + 0.02, doo: a + 0.8, poza: poza8, el: (t, c) => <Odczyt t={t} a={a + 0.02} kadr={c} p={P8[i]} zostaje={0.26} sk={0.8} /> })
    B.dz('dotyk', a, 0.9)
    B.dz('klik', a + 0.04, 0.8)
  })
  B.N.push({ od: N8 + 0.1, doo: D8[1] + 0.42, poza: poza8, el: (t, c) => <Palec t={t} od={N8 + 0.1} doo={D8[1] + 0.42} kadr={c} p={(x) => w3(lerp3(P8[0], P8[1], k(x, D8[0] + 0.2, D8[1] - 0.1, IOQ)), U.nor, 0.1)} dot={D8} sk={0.72} /> })
  B.dz('lampka', N8, 1)
  B.dz('uderzenie', N8 + 0.04, 0.9)
  B.dz('uderzenie', got - 0.04, 1)

  // ═════ 9. Ekran nie działa, a drukarka drukuje: przyciski z boku i diody ═════
  const FE = T(9, 'przyciski') + 0.3
  const PA = T(9, 'działają') + 0.24
  const DIO = T(9, 'stan')
  const NIE10 = T(10, 'dalej') + 0.02
  const k9: Kl[] = [
    kl(N9, K.calosc, { az: -24, el: 27, dm: 0.92 }),
    kl(T(9, 'dalej') + 0.1, K.calosc, { az: -14, el: 30, dm: 0.84 }),
    kl(FE - 0.1, K.guziki, { az: 2, dm: 1.4, cel: w3([GUZ.feed[0] - 2.3, GUZ.feed[1], GUZ.feed[2]], gora, 1) }),
    kl(PA + 0.2, K.guziki, { az: 5, dm: 1.34, cel: w3([GUZ.feed[0] - 2.3, GUZ.feed[1], GUZ.feed[2]], gora, 0.98) }),
    kl(DIO + 0.44, K.diody, { az: -2, dm: 1.12, cel: w3(LEDY.data, gora, 0.3) }),
    kl(NIE10 - 0.06, K.diody, { az: 3, dm: 1.04, cel: w3(LEDY.data, gora, 0.3) }),
    kl(NIE10 + 0.62, K.panel, { az: -4, dm: 0.9, cel: w3(EKR.sr, gora, 0.9) }),
    kl(T(10, 'wymienić') + 0.1, K.panel, { az: -14, el: K.panel.el - 26, dm: 1.2, cel: w3(EKR.sr, U.nor, 2.4) }),
    kl(T(10, 'zgłoś') + 0.5, K.panel, { az: -19, el: K.panel.el - 30, dm: 1.14, cel: w3(EKR.sr, U.nor, 2.6) }),
  ]
  const kam9 = (t: number) => lot(t, k9)
  // drukuje do pauzy; wysuw przesuwa jedną pustą etykietę
  const f9 = (t: number) => bieg(t, N9 + 0.3, T(9, 'dalej') + 0.4, 6.4) + 5.4 * k(t, FE + 0.08, FE + 0.62, (v) => v)
  const poza9 = (kol: string | null): Poza => (d, t) => {
    const c = kam9(t)
    const pau = t > PA + 0.06
    stan(d, H, pau ? 'pauza' : 'gotowa', t, pau ? { z: 'gotowa', x: k(t, PA + 0.06, PA + 0.16) } : {})
    pokaz(d, t, [[-1, CZERN]])
    const p = f9(t)
    d.etykiety({ posuw: p, wystaje: 0.4 + Math.min(11, p), druk: 'druk' })
    d.wcisnij('feed', trzymaj(t, FE, FE + 0.14))
    d.wcisnij('pauza', trzymaj(t, PA, PA + 0.14))
    const h = 4.4 * k(t, T(10, 'trzeba') - 0.06, T(10, 'wymienić') + 0.24, IO)
    if (h > 0) wyjety(d, H, h, 22 * (h / 4.4))
    return { kadr: c, ust: kol ? zalane(kol, c) : swiatlo(c) }
  }
  const p9 = poza9(null)
  fala(N9, EKR.sr, p9, kam8)
  B.napis('drukuje dalej', T(9, 'możesz') + 0.02, T(9, 'przyciski') - 0.1)
  B.dz('druk', N9 + 0.3, 0.45, { dl: T(9, 'dalej') + 0.1 - N9 })
  B.napis('przyciski działają osobno', T(9, 'przyciski') + 0.04, DIO - 0.08)
  B.R.push({ i: 'feed', od: FE - 0.1, doo: FE + 0.18, poza: p9 })
  B.R.push({ i: 'pauza', od: PA - 0.1, doo: PA + 0.18, poza: p9 })
  B.podpis('wysuw', GUZ.feed, FE + 0.1, DIO - 0.06, -300, 60)
  B.podpis('pauza', GUZ.pauza, PA + 0.06, DIO - 0.06, -300, -20)
  B.dz('guziki', FE, 1)
  B.dz('druk', FE + 0.08, 0.35, { dl: 0.54 })
  B.dz('guziki', PA, 1)
  B.napis('stan pokazują diody', DIO + 0.04, NIE10 - 0.02)
  B.dz('lampka', DIO + 0.4, 0.7)
  const rzad = (() => {
    const [a, b] = [LEDY.status, LEDY.network]
    const [g, x] = [H.t ? [0.58, -0.48] : [0.5, -0.6], 0.78]
    return [w3([a[0] - x, a[1], a[2]], gora, g[0]), w3([b[0] + x, b[1], b[2]], gora, g[0]), w3([b[0] + x, b[1], b[2]], gora, g[1]), w3([a[0] - x, a[1], a[2]], gora, g[1])]
  })()
  B.N.push({ od: DIO + 0.36, doo: NIE10 + 0.06, poza: p9, el: (t, c) => <Obwod t={t} od={DIO + 0.36} doo={NIE10 + 0.06} kadr={c} P={rzad} kol={NIEB} ods={6} /> })

  // ═════ 10. Ekran dalej nie reaguje: czerwone zalanie, moduł ekranu wychodzi z panelu ═════
  const zgl = T(10, 'zgłoś')
  const p10 = poza9(CZERW)
  fala(NIE10, LEDY.data, p10, kam9, '#FFFFFF', 0.4)
  const DZ = T(10, 'nie') + 0.06
  B.N.push({ od: DZ - 0.3, doo: T(10, 'trzeba'), poza: p10, el: (t, c) => <Palec t={t} od={DZ - 0.3} doo={T(10, 'trzeba')} kadr={c} p={() => w3(EKR.sr, U.nor, 0.1)} dot={[DZ]} sk={0.8} /> })
  B.N.push({ od: DZ, doo: DZ + 0.5, poza: p10, el: (t, c) => <Odczyt t={t} a={DZ} kadr={c} p={EKR.sr} brak sk={0.9} /> })
  B.dz('dotyk', DZ, 0.9)
  B.napis('ekran do wymiany', T(10, 'trzeba') + 0.04, zgl - 0.06)
  B.dz('uderzenie', NIE10 + 0.04, 0.9)
  B.dz('kaseta', T(10, 'trzeba'), 0.8)
  B.dz('wysun', T(10, 'go'), 0.7)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: EKR.sr })
  return q
}

export const Zd621dEkranNieReaguje = utworzFilm('ZD621d', ekranNieReaguje)
export const Zd621tEkranNieReaguje = utworzFilm('ZD621t', ekranNieReaguje)
