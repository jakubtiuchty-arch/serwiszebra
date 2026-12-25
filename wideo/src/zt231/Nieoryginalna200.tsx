import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, LEWE, OUT, TUSZ, clamp01, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, bieg, czerwono, jasno, lerp3, lot, type Kl } from './Film'
import { Kabel, zlacza } from './dodatki'
import { boczna, plotno, tekstura, wygladz, zaokr, type Drukarka } from './model'
import type { Poza } from './Zasoby'
import { ZIEL, cien, haslo, oknoSlowa, panel, scenaKoncowa, utworzFilm, wBok, zalane, type Budowa, type Koniec, type St } from './Zestaw'
import { BLEDY, GORA200, GOTOWA, RDY, kadry200 } from './Zestaw200'

// ZT220 i ZT230: głowica nie jest oryginalna (STATUS, PAUSE i DATA świecą na czerwono; ZT230: PH NOT AUTHENTICATED).
// Motyw: sprawdzanie oryginalności. Jasna linia skanująca przejeżdża przez kadr i zostawia za sobą prześwietlony obraz:
// najpierw odsłania głowicę w drukarce, potem porównuje dwie głowice (zamiennik czerwony, oryginał zielony),
// prześwietla kabel, a na końcu wraca do diody STATUS i zapala ją na zielono.

// ═════════════════════════ prześwietlenie ═════════════════════════

const XMAT = new Map<string, THREE.ShaderMaterial>()
/** materiał jak na zdjęciu rentgenowskim: przyciemnia to, co jest za nim, najmocniej przy krawędziach brył */
const xmat = (kol: string, a: number, b: number) => {
  const kl = `${kol}|${a}|${b}`
  let m = XMAT.get(kl)
  if (!m) {
    m = new THREE.ShaderMaterial({
      uniforms: { kol: { value: new THREE.Color(kol) }, ab: { value: new THREE.Vector2(a, b) } },
      vertexShader: `#include <common>
        varying vec3 vN; varying vec3 vV;
        void main(){
          #include <beginnormal_vertex>
          #include <defaultnormal_vertex>
          #include <begin_vertex>
          #include <project_vertex>
          vN = transformedNormal; vV = -mvPosition.xyz;
        }`,
      fragmentShader: `uniform vec3 kol; uniform vec2 ab; varying vec3 vN; varying vec3 vV;
        void main(){ float f = 1. - abs(dot(normalize(vN), normalize(vV)));
          gl_FragColor = vec4(mix(vec3(1.), kol, clamp(ab.x + ab.y * f * f * f, 0., 1.)), 1.); }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.ZeroFactor,
      blendDst: THREE.SrcColorFactor,
      toneMapped: false,
    })
    XMAT.set(kl, m)
  }
  return m
}
type Zmiana = { m: THREE.Mesh; mat: THREE.Material | THREE.Material[]; c: boolean }
const ZMIANY = new WeakMap<Drukarka, Zmiana[]>()
/** prześwietla wskazane grupy (bez tych z pola bez); po klatce wszystko wraca do zwykłego wyglądu */
export const przeswietl = (d: Drukarka, g: THREE.Object3D[], o: { kol?: string; a?: number; b?: number; bez?: THREE.Object3D[] } = {}) => {
  let L = ZMIANY.get(d)
  if (!L) {
    ZMIANY.set(d, (L = []))
    const l = L
    d.poZeruj.push(() => {
      for (const z of l) {
        z.m.material = z.mat
        z.m.castShadow = z.c
      }
      l.length = 0
    })
  }
  const { kol = '#5D7387', a = 0.045, b = 0.62 } = o
  const X = xmat(kol, a, b)
  const omin = new Set<THREE.Object3D>()
  o.bez?.forEach((x) => x.traverse((m) => void omin.add(m)))
  for (const r of g)
    r.traverse((m) => {
      if (!(m instanceof THREE.Mesh) || Array.isArray(m.material) || omin.has(m)) return
      const mt = m.material as THREE.Material
      // diody, ekran i napisy zostają
      if (mt instanceof THREE.ShaderMaterial || mt instanceof THREE.MeshBasicMaterial) return
      L!.push({ m, mat: mt, c: m.castShadow })
      m.castShadow = false
      m.material = mt.transparent ? xmat('#FFFFFF', 0, 0) : X
    })
}

// ═════════════════════════ prawdziwa głowica ZT220 / ZT230 ═════════════════════════
// Kształt ze zdjęcia części w sklepie (podstawa z wygiętymi blaszkami, pasek grzejny, zielona płytka, czarna osłona)
// i z rysunków w instrukcji serwisowej serii ZT200 (dwa trzpienie blokujące, jedna szeroka wtyczka, wiązka czarnych przewodów).

export type Stan = { poz: V3; ry?: number; rx?: number }
/** miejsce głowicy w drukarce */
export const DOM: V3 = [2.7, 12.5, 15.6]
/** głowica w drukarce, gdy cały zespół jest uniesiony o kąt kat (jak d.glowica.rotation.x = -kat) */
export const wDrukarce = (kat = 0): Stan => {
  const [y, z] = [DOM[1] - 12.75, DOM[2] - 8.6]
  return { poz: [DOM[0], 12.75 + y * Math.cos(kat) + z * Math.sin(kat), 8.6 + z * Math.cos(kat) - y * Math.sin(kat)], rx: -kat }
}
const kw = (s: Stan) => new THREE.Quaternion().setFromEuler(new THREE.Euler(s.rx ?? 0, s.ry ?? 0, 0, 'YXZ'))
/** punkt głowicy (x wzdłuż, y w górę, z do przodu; środek podstawy = 0) w przestrzeni */
export const naGl = (s: Stan, p: V3): V3 => new THREE.Vector3(...p).applyQuaternion(kw(s)).add(new THREE.Vector3(...s.poz)).toArray() as V3
export const miedzy = (a: Stan, b: Stan, x: number): Stan => ({ poz: lerp3(a.poz, b.poz, x), ry: lerp(a.ry ?? 0, b.ry ?? 0, x), rx: lerp(a.rx ?? 0, b.rx ?? 0, x) })
/** środek gniazda, w które wchodzi wtyczka */
export const GNIAZDO: V3 = [0, 0.86, -0.95]
/** dwa trzpienie, na których wisi głowica: ±x */
export const TRZPIEN: V3 = [3.1, 1.3, 0.62]

export type Glo = { g: THREE.Group; wtyk: THREE.Group; zyly: Kabel[]; wiazki: Kabel[]; opaski: Kabel[]; rdzenie: Kabel[]; mRdz: THREE.MeshStandardMaterial[] }
const GLO = new WeakMap<Drukarka, { gl: Glo[]; stara: THREE.Mesh[] }>()
const nowaGlowica = (d: Drukarka, root: THREE.Object3D): Glo => {
  const M = d.mat
  const g = new THREE.Group()
  const siatka = (geo: THREE.BufferGeometry, m: THREE.Material, r: THREE.Object3D = g, c = true) => {
    const s = new THREE.Mesh(geo, m)
    s.castShadow = c
    s.receiveShadow = true
    r.add(s)
    return s
  }
  const alu = new THREE.MeshStandardMaterial({ color: '#CDD2D6', metalness: 0.82, roughness: 0.36, envMapIntensity: 1.6 })
  const osl = new THREE.MeshPhysicalMaterial({ color: '#101113', roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.28 })
  // aluminiowa podstawa i wygięte blaszki na końcach
  siatka(boczna(zaokr([[-1.9, 0], [-1.9, 0.5, 0.06], [2.0, 0.5, 0.08], [2.0, -0.02, 0.05]]), -6.2, 6.2, 0.04), alu)
  for (const s of [-1, 1]) {
    const p: [number, number][] = [[6.0, 0.06], [6.5, 0.06], [6.72, 0.4], [7.02, 0.4], [7.02, 0.52], [6.64, 0.52], [6.42, 0.18], [6.0, 0.18]]
    const sh = new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(s * x, y)))
    const e = new THREE.ExtrudeGeometry(sh, { depth: 2.1, bevelEnabled: false })
    e.translate(0, 0, -1.1)
    siatka(wygladz(e, 0.3), alu)
  }
  // pasek ceramiczny z linią punktów grzejnych, obok zielona płytka (kolejność i barwy ze zdjęcia części)
  {
    const [W, Hh] = [2480, 280]
    const kan = plotno(W, Hh)
    const c = kan.getContext('2d')!
    const pas: [number, number, string][] = [[0, 10, '#7A5138'], [10, 74, '#16302F'], [74, 86, '#0D1413'], [86, 100, '#8B8385'], [100, 112, '#0D1413'], [112, 168, '#16302F'], [168, 178, '#7A5138'], [178, 240, '#0E8A4E'], [240, 252, '#0A6A3D'], [252, 262, '#8FD6C0'], [262, 280, '#101113']]
    for (const [a, b, kol] of pas) {
      c.fillStyle = kol
      c.fillRect(0, a, W, b - a + 1)
    }
    c.fillStyle = '#7A5138'
    for (const x of [0, W - 12]) c.fillRect(x, 0, 12, 178)
    const [z0, z1, y0] = [1.93, 0.42, -0.045]
    const gp = new THREE.BufferGeometry()
    gp.setAttribute('position', new THREE.Float32BufferAttribute([-6.1, y0, z0, 6.1, y0, z0, -6.1, y0, z1, 6.1, y0, z1], 3))
    gp.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2))
    gp.setIndex([0, 2, 1, 1, 2, 3])
    gp.computeVertexNormals()
    siatka(gp, new THREE.MeshPhysicalMaterial({ map: tekstura(kan), roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2, side: THREE.DoubleSide }), g, false)
  }
  // czarna osłona: klin z podłużnym stopniem
  siatka(boczna(zaokr([[0.5, 0.04], [0.5, -0.1, 0.03], [0.2, -0.2, 0.04], [0.06, -0.31, 0.04], [-1.9, -0.72, 0.1], [-2.12, -0.62, 0.08], [-2.12, 0.04]]), -6.05, 6.05, 0.05), osl)
  for (const x of [-5.75, 5.75]) siatka(new RoundedBoxGeometry(0.34, 0.1, 0.5, 2, 0.03), new THREE.MeshStandardMaterial({ color: '#5E2F1B', roughness: 0.6 }), g, false).position.set(x, -0.2, 0.17)
  // dwa trzpienie blokujące: szyjka i szersza główka
  const tocz = (p: [number, number][]) => wygladz(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 40), 0.5)
  for (const x of [-3.1, 3.1]) siatka(tocz([[0, 0.45], [0.42, 0.45], [0.42, 0.74], [0.39, 0.77], [0.23, 0.77], [0.23, 1.02], [0.36, 1.02], [0.4, 1.06], [0.4, 1.36], [0.35, 1.42], [0, 1.42]]), M.metal).position.set(x, 0, 0.62)
  // gniazdo: czarna ramka z pinami
  siatka(new RoundedBoxGeometry(5.0, 0.72, 0.5, 2, 0.06), M.czarny).position.set(0, 0.86, -0.66)
  const zl = new THREE.MeshStandardMaterial({ color: '#D9B25A', metalness: 0.85, roughness: 0.3 })
  for (let i = 0; i < 16; i++) siatka(new THREE.BoxGeometry(0.09, 0.09, 0.42), zl, g, false).position.set(-2.1 + i * 0.28, 0.86, -1.05)
  root.add(g)
  // wtyczka: biała, szeroka, jedna; początek układu w płaszczyźnie gniazda, przewody wychodzą w −z
  const wtyk = new THREE.Group()
  g.add(wtyk)
  const biel = new THREE.MeshPhysicalMaterial({ color: '#E9ECEC', roughness: 0.42, clearcoat: 0.3 })
  siatka(new RoundedBoxGeometry(4.7, 0.62, 0.92, 3, 0.07), biel, wtyk).position.z = -0.46
  for (const x of [-1.5, 0, 1.5]) siatka(new RoundedBoxGeometry(0.5, 0.1, 0.5, 2, 0.04), biel, wtyk).position.set(x, 0.33, -0.44)
  for (let i = 0; i < 16; i++) siatka(new THREE.BoxGeometry(0.15, 0.22, 0.02), M.czarny, wtyk, false).position.set(-2.1 + i * 0.28, 0, 0.005)
  const kab = new THREE.MeshPhysicalMaterial({ color: '#17181A', roughness: 0.55, clearcoat: 0.25 })
  const opM = new THREE.MeshPhysicalMaterial({ color: '#F1F2F2', roughness: 0.5 })
  const rob = (n: number, r: number, m: THREE.Material, seg: number) =>
    Array.from({ length: n }, () => {
      const q = new Kabel(r, m, seg, 12)
      root.add(q.m)
      return q
    })
  const mRdz = [0, 1, 2, 3].map(() => new THREE.MeshStandardMaterial({ color: '#D8803A', metalness: 0.5, roughness: 0.4 }))
  return { g, wtyk, zyly: rob(16, 0.085, kab, 26), wiazki: rob(2, 0.3, kab, 70), opaski: rob(6, 0.35, opM, 6), rdzenie: mRdz.map((m) => rob(1, 0.11, m, 50)[0]), mRdz }
}
/** dwie prawdziwe głowice; każda ma własny stan, po klatce znikają */
export const glowice = (d: Drukarka) => {
  let q = GLO.get(d)
  if (!q) {
    const root = d.g.parent ?? d.g
    const stara: THREE.Mesh[] = []
    // uproszczony blok głowicy w modelu drukarki: zastępuje go prawdziwa część
    d.glowica.traverse((m) => {
      if (!(m instanceof THREE.Mesh)) return
      m.geometry.computeBoundingBox()
      const b = m.geometry.boundingBox!
      if (m.position.length() < 1e-6 && b.min.y > 12.3 && b.max.y < 13.36 && b.min.z > 14.4 && b.max.z < 18.25) stara.push(m)
    })
    q = { gl: [nowaGlowica(d, root), nowaGlowica(d, root)], stara }
    GLO.set(d, q)
    const s = q
    const zer = () => {
      for (const x of s.gl) {
        x.g.visible = false
        x.wtyk.position.set(...GNIAZDO)
        x.wtyk.rotation.set(0, 0, 0)
        for (const y of [...x.zyly, ...x.wiazki, ...x.opaski, ...x.rdzenie]) y.m.visible = false
        x.mRdz.forEach((m) => m.color.set('#D8803A'))
      }
      for (const m of s.stara) m.visible = true
    }
    d.poZeruj.push(zer)
    zer()
  }
  return q
}
/** stawia głowicę nr i w miejsce uproszczonej głowicy z modelu */
export const postaw = (d: Drukarka, i: number, s: Stan) => {
  const q = glowice(d)
  const x = q.gl[i]
  x.g.visible = true
  x.g.position.set(...s.poz)
  x.g.quaternion.copy(kw(s))
  x.wtyk.visible = false
  for (const m of q.stara) m.visible = false
  return x
}
export const krzywa = (p: V3[]) => new THREE.CatmullRomCurve3(p.map((v) => new THREE.Vector3(...v)), false, 'centripetal', 0.5)
export const wycinek = (c: THREE.CatmullRomCurve3, a: number, b: number, n = 6): V3[] => Array.from({ length: n }, (_, i) => c.getPointAt(clamp01(lerp(a, b, i / (n - 1)))).toArray() as V3)
/**
 * Kabel głowicy: 16 cienkich przewodów z jednej wtyczki schodzi się w dwie wiązki. droga = punkty w przestrzeni od miejsca, gdzie przewody się schodzą.
 * wys = wtyczka wysunięta z gniazda (cm), skos = wtyczka przekrzywiona (rad): po jednej stronie styki odstają.
 * Zwraca krzywe obu wiązek (0 = zasilanie, 1 = dane) i punkty 16 przewodów od wtyczki do wiązki, np. do biegnących odcinków danych.
 */
export const kabel = (d: Drukarka, i: number, s: Stan, droga: V3[], o: { wys?: number; skos?: number; bok?: V3; opaski?: number[] } = {}) => {
  const { wys = 0, skos = 0, bok = [0, 0.34, 0], opaski = [0.06, 0.34, 0.62] } = o
  const x = glowice(d).gl[i]
  x.wtyk.visible = true
  x.wtyk.position.set(GNIAZDO[0], GNIAZDO[1], GNIAZDO[2] - wys)
  x.wtyk.rotation.set(0, skos, 0)
  const q = kw(s)
  const wt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, skos, 0))
  const wPrz = (p: V3): V3 => new THREE.Vector3(...p).applyQuaternion(wt).add(x.wtyk.position).applyQuaternion(q).add(new THREE.Vector3(...s.poz)).toArray() as V3
  const C = [-1, 1].map((z) => krzywa(droga.map((p) => [p[0] + z * bok[0], p[1] + z * bok[1], p[2] + z * bok[2]] as V3)))
  const zyly: V3[][] = []
  x.zyly.forEach((zl, j) => {
    const n = j < 8 ? 0 : 1
    const px = -2.1 + j * 0.28
    const kon = C[n].getPointAt(0)
    const kie = C[n].getTangentAt(0)
    const kat = (j % 8) * 0.785
    const e = kon.clone().add(new THREE.Vector3(Math.cos(kat) * 0.17, Math.sin(kat) * 0.17, 0))
    zyly.push([wPrz([px, 0, -0.86]), wPrz([px, 0, -1.35]), e.clone().addScaledVector(kie, -0.9).toArray() as V3, e.addScaledVector(kie, 0.5).toArray() as V3])
    zl.ustaw(zyly[j])
    zl.m.visible = true
  })
  C.forEach((c, n) => {
    x.wiazki[n].ustaw(c.getSpacedPoints(14).map((p) => p.toArray() as V3))
    x.wiazki[n].m.visible = true
    const L = c.getLength()
    opaski.slice(0, 3).forEach((u, j) => {
      const w = x.opaski[n * 3 + j]
      w.ustaw(wycinek(c, u, u + 0.24 / L, 3))
      w.m.visible = true
    })
  })
  return Object.assign(C, { zyly })
}

// ═════════════════════════ linia skanująca i plansze ═════════════════════════

/** jasna linia przez cały kadr: x (albo y, gdy leży poziomo) w pikselach */
const Linia: React.FC<{ x: number; pion?: boolean }> = ({ x, pion = true }) =>
  x < -24 || x > (pion ? 1944 : 1104) ? null : (
    <div style={{ position: 'absolute', left: pion ? x - 13 : 0, top: pion ? 0 : x - 13, width: pion ? 26 : 1920, height: pion ? 1080 : 26, background: '#FFFFFF', boxSizing: 'border-box', borderStyle: 'solid', borderColor: TUSZ, borderWidth: pion ? '0 5px' : '5px 0' }} />
  )
const LG = -30 // linia schowana za lewym brzegiem
const PG = 1950 // i za prawym
type F = (t: number) => number
const lewa = (f: F) => (t: number) => (f(t) >= 1920 ? null : f(t) <= 0 ? 'M0 0Z' : `M0 0H${f(t).toFixed(1)}V1080H0Z`)
const prawa = (f: F) => (t: number) => (f(t) <= 0 ? null : f(t) >= 1920 ? 'M0 0Z' : `M${f(t).toFixed(1)} 0H1920V1080H${f(t).toFixed(1)}Z`)
const nad = (f: F) => (t: number) => (f(t) >= 1080 ? null : f(t) <= 0 ? 'M0 0Z' : `M0 0H1920V${f(t).toFixed(1)}H0Z`)
const PRZ = Easing.bezier(0.45, 0.05, 0.55, 0.95)

export const Plytka: React.FC<{ x: number; y: number; we: number; wy?: number; tlo?: string; kol?: string; rozm?: number; children: React.ReactNode }> = ({ x, y, we, wy = 0, tlo = '#FFFFFF', kol = TUSZ, rozm = 56, children }) =>
  we <= 0.01 || wy >= 0.99 ? null : (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${lerp(0.7, 1, we)})`, opacity: clamp01(we * 3) * (1 - wy), background: tlo, color: kol, borderRadius: 18, padding: '10px 30px 14px', fontSize: rozm, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.1, whiteSpace: 'nowrap', fontFamily: FONT }}>{children}</div>
  )

/** cyfra 5 o wysokości 3 mm złożona z punktów głowicy: n punktów na milimetr */
const PUNKTY = new Map<number, boolean[][]>()
const punkty = (n: number) => {
  let w = PUNKTY.get(n)
  if (!w) {
    const N = 3 * n
    const kan = plotno(N * 16, N * 16)
    const c = kan.getContext('2d', { willReadFrequently: true })!
    c.fillStyle = '#FFF'
    c.fillRect(0, 0, kan.width, kan.height)
    c.fillStyle = '#000'
    c.textAlign = 'center'
    c.font = `800 ${kan.height * 1.16}px InterHC, Inter, Arial, sans-serif`
    const m = c.measureText('5')
    c.fillText('5', kan.width / 2, kan.height / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
    const px = c.getImageData(0, 0, kan.width, kan.height).data
    w = Array.from({ length: N }, (_, j) => Array.from({ length: N }, (_, i) => px[4 * ((j * 16 + 8) * kan.width + i * 16 + 8)] < 128))
    PUNKTY.set(n, w)
  }
  return w
}
/** próbka wydruku: rośnie za linią skanującą (lin = położenie linii w px kadru) */
const Probka: React.FC<{ x: number; y: number; w: number; n: number; lin: number; dy: number }> = ({ x, y, w, n, lin, dy }) => {
  const P = punkty(n)
  const s = w / P.length
  const [x0, W] = [x - w / 2 - 30, w + 60]
  const wid = clamp01((lin - x0) / W)
  if (wid <= 0 || dy > 900) return null
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, transform: `translateY(${dy.toFixed(1)}px)` }}>
      <clipPath id={`pr${n}`}><rect x={x0} y={0} width={W * wid} height={1080} /></clipPath>
      <g clipPath={`url(#pr${n})`}>
        <rect x={x0} y={y - w / 2 - 30} width={W} height={W} rx={22} fill="#FFFFFF" />
        {P.flatMap((r, j) => r.map((c, i) => c && <rect key={`${i}-${j}`} x={x - w / 2 + i * s + s * 0.05} y={y - w / 2 + j * s + s * 0.05} width={s * 0.9} height={s * 0.9} fill={TUSZ} />))}
      </g>
    </svg>
  )
}

// ═════════════════════════ film ═════════════════════════

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const Z230 = H.w === 'ZT230'
  const S = (n: number) => B.S(n)
  const { DP, PAN, ED } = kadry200(H)
  const LED = H.LED
  const ZLE = BLEDY.obca.st(0)
  const ZLCD = BLEDY.obca.lcd
  const lcd = (d: Drukarka, s: Parameters<Drukarka['lcd']>[0]) => Z230 && d.lcd(s)
  const DB = Z230 ? 13.2 : 12.4 // zbliżenie na diody (i ekran)
  /** linia widoczna od a do b */
  const linia = (f: F, a: number, b: number, pion = true) => B.N.push({ od: a, doo: b, el: (t) => <Linia x={f(t)} pion={pion} /> })
  const wPrawo = (a: number, b: number): F => (t) => lerp(LG, PG, k(t, a, b, PRZ))
  const wLewo = (a: number, b: number): F => (t) => lerp(PG, LG, k(t, a, b, PRZ))

  // ═════ 1–2. Nazwa modelu; linia odsłania środek drukarki i wraca do diody, z której rusza czerwień; NIEORYGINALNA ═════
  const FL = Z230 ? T(1, 'czerwono') - 0.02 : T(1, 'trzy') - 0.02
  const s3 = S(3)
  const zna = T(2, 'znaczy')
  const gl2 = T(2, 'głowica')
  const ory = T(2, 'oryginalna')
  const nie2 = T(2, 'nie', 2)
  const BL = FL + (Z230 ? 0.86 : 0.74)
  const k1: Kl[] = [
    { t: 0, az: -17, el: 6, d: 116, cel: [0, 21.6, 0], fov: 28 },
    { t: FL - 0.1, az: -5, el: 5, d: 104, cel: [0, 22.2, 0], fov: 28 },
    { t: FL + 0.3, az: -5, el: 5, d: 98, cel: [-0.6, 22.2, 1], fov: 28 },
    { t: BL, az: -9, el: 4, d: DB, cel: ED, fov: 28 },
    { t: zna - 0.4, az: 5, el: 3, d: DB * 0.93, cel: ED, fov: 28 },
    { t: zna + 0.3, az: 31, el: 7, d: 110, cel: [0, 21.6, 0], fov: 28 },
    { t: nie2 - 0.1, az: 38, el: 8, d: 107, cel: [0, 21.6, 0], fov: 28 },
    { t: nie2 + 0.62, az: 40, el: 9, d: 62, cel: [2, 15.4, 9], fov: 28 },
    { t: s3 + 0.5, az: 44, el: 9, d: 57, cel: [2.6, 14.8, 12], fov: 28 },
  ]
  const xD = naEkran(lot(FL, k1), LED(0))[0]
  const Q1 = 0.34 + 0.42 * (FL - 0.34)
  const l1: F = (t) => (t < Q1 + 0.12 ? lerp(LG, 1640, k(t, 0.34, Q1, IO)) : t < FL ? lerp(1640, xD, k(t, Q1 + 0.12, FL, Easing.bezier(0.5, 0, 0.75, 0.7))) : lerp(xD, LG, k(t, FL, FL + 0.24, OUT)))
  const w1 = haslo({ tx: H.w, ref: lot(1, k1, { dryf: 0 }), gora: GORA200, szer: 0.72 })
  const W2 = ory - 0.3
  const w2 = haslo({ tx: 'NIEORYGINALNA', ref: lot((W2 + nie2) / 2, k1, { dryf: 0 }), gora: GORA200, szer: 0.84 })
  /** głowica w drukarce; na „nie przyjmuje” drukarka wysuwa ją z siebie do przodu */
  const st1 = (t: number): Stan => {
    const u = k(t, nie2 - 0.02, nie2 + 0.44, OUT)
    return { poz: [DOM[0], DOM[1] + 0.4 * u, DOM[2] + 10.5 * u] }
  }
  const p1 = (x: boolean, czer: boolean): Poza => (d, t) => {
    const c = lot(t, k1)
    panel(d, czer ? ZLE : GOTOWA)
    lcd(d, czer ? ZLCD : RDY)
    d.etykiety({ wystaje: 0.6, druk: 'puste' })
    if (x && czer) {
      // widać tylko głowicę, reszta drukarki jest prześwietlona
      postaw(d, 0, st1(t))
      przeswietl(d, [d.g], { a: 0.04, b: 0.5, kol: '#4A0B08' })
    } else if (x) przeswietl(d, Object.values(d.czesci))
    if (!czer || t < FL + 0.7) w1(d, c, 1, czer ? '#FFFFFF' : TUSZ)
    const u2 = czer ? oknoSlowa(t, W2, nie2 + 0.04) : 0
    if (u2 > 0.003) w2(d, c, u2, '#FFFFFF')
    return { kadr: c, ust: (czer ? czerwono : jasno)(cien(c)) }
  }
  B.ujecie({ od: 0, doo: FL + 0.5, poza: p1(false, false) })
  B.ujecie({ od: 0.3, doo: FL + 0.4, sc: lewa(l1), poza: p1(true, false) })
  const pC = p1(false, true)
  B.ujecie({ od: FL, krag: { p: LED(0), dl: 0.44 }, poza: pC })
  const A2 = zna + 0.16
  const l2 = wPrawo(A2, gl2 + 0.42)
  B.ujecie({ od: A2, sc: lewa(l2), poza: p1(true, true) })
  linia(l1, 0.3, FL + 0.3)
  linia(l2, A2, gl2 + 0.5)
  if (!Z230) {
    // trzy diody po kolei, na słowa lektora
    const naz: [string, number][] = [['STATUS', T(2, 'status')], ['PAUSE', T(2, 'pauza')], ['DATA', T(2, 'dane')]]
    naz.forEach(([tx, a], i) => {
      B.podpis(tx, LED(i), a - 0.06, zna - 0.34, [-330, 0, 330][i], [-215, -260, -215][i], { poza: pC })
      B.dz('lampka', a, 0.7)
    })
    B.napis('trzy czerwone diody', FL + 0.74, T(2, 'status') - 0.5)
  } else B.napis('trzy czerwone diody', FL + 1.04, FL + 2.7, { y: 38 }) // wyżej, żeby nie zasłonić diod
  B.podpis('głowica', (t) => naGl(st1(t), [6, 0.3, 1.6]), gl2 + 0.16, nie2 - 0.1, 420, 200, { poza: pC })
  B.podpis('drukarka jej nie przyjmuje', (t) => naGl(st1(t), [5, 0.2, 2]), nie2 + 0.12, s3 - 0.24, 560, 150, { poza: pC })
  B.dz('szum', 0.05, 0.4)
  B.dz('skaner', 0.4, 0.4)
  B.dz('wysun', Q1 + 0.3, 0.4)
  B.dz('uderzenie', FL + 0.06, 1)
  B.dz('lampka', FL, 0.9)
  B.dz('klik', BL, 0.4)
  if (Z230) B.dz('licznik', FL + 0.3, 0.4)
  B.dz('szum', zna - 0.1, 0.4)
  B.dz('skaner', A2 + 0.1, 0.35)
  B.dz('uderzenie', W2 + 0.04, 0.9)
  B.dz('wysun', nie2 + 0.1, 0.8)
  B.dz('klik', nie2 + 0.42, 0.7)

  // ═════ 3. Wyłączyć, pół minuty, włączyć: linia odmierza czas i wprowadza widok panelu ═════
  const WYL = T(3, 'drukarkę') + 0.16
  const WLA = T(3, 'włącz') - 0.06
  const POWR = WLA + 2.2 // czerwone diody wracają
  const spr = T(4, 'sprawdź')
  const W = zlacza(H.w).wlacznik
  const l3 = wPrawo(s3 - 0.2, s3 + 0.36)
  const L4 = WYL + 0.16
  const l4: F = (t) => (t < WLA ? lerp(PG, 620, k(t, L4, WLA, (v) => v)) : lerp(620, LG, k(t, WLA + 0.12, WLA + 0.5, IO)))
  const kW: Kl[] = [
    { t: s3 - 0.2, az: -142, el: 9, d: 34, cel: W, fov: 28 },
    { t: WYL, az: -155, el: 7, d: 19, cel: W, fov: 28 },
    { t: WLA + 0.5, az: -163, el: 6, d: 17, cel: W, fov: 28 },
  ]
  const srL = (t: number) => (Math.min(1920, Math.max(500, l4(t))) / 2 - 960) / 1920 // przełącznik stoi na środku lewej części
  const pW: Poza = (d, t) => {
    d.dod.wlacznik(1 - k(t, WYL - 0.03, WYL + 0.03, (v) => v) + k(t, WLA - 0.03, WLA + 0.03, (v) => v))
    d.dod.zasilanie(0, null)
    const c = wBok(lot(t, kW), srL(t))
    return { kadr: c, ust: jasno({ klucz: [-18, 34, -46], cienR: 12, cienCel: W }) }
  }
  const s5 = S(5)
  const s6 = S(6)
  const kto = T(4, 'ktoś')
  const zam = T(4, 'zamiennik')
  const zad = T(4, 'nie')
  const pot = T(5, 'potrzebna')
  const ory5 = T(5, 'oryginalna')
  const zeb = T(5, 'zebry')
  const WYJ = kto + 0.06 // głowica rusza z drukarki
  const JEST = WYJ + 1.06
  const PORR = pot + 0.1 // druga głowica wjeżdża
  const D4 = Z230 ? 18 : 15
  const Y = 15 // wysokość, na której stoją głowice wyjęte z drukarki
  const k3: Kl[] = [
    { t: L4, az: -10, el: 5, d: DP * 1.04, cel: PAN, fov: 28 },
    { t: WLA + 0.5, az: -3, el: 5, d: DP * 0.94, cel: PAN, fov: 28 },
    { t: POWR - 0.2, az: 2, el: 4, d: D4, cel: ED, fov: 28 },
    { t: POWR + 0.3, az: 4, el: 4, d: D4 * 0.96, cel: ED, fov: 28 },
    { t: spr + 0.5, az: 24, el: 8, d: 86, cel: [0, 15, 2], fov: 28 },
    { t: WYJ + 0.1, az: 25, el: 8, d: 80, cel: [0, 15, 4], fov: 28 },
    { t: JEST, az: 0, el: 3, d: 32, cel: [0, Y + 0.1, 0], fov: 28 },
    { t: s5 - 0.1, az: -4, el: 3, d: 27, cel: [0, Y - 0.6, 0], fov: 28 },
    { t: PORR + 0.5, az: 0, el: 3, d: 42, cel: [0, Y - 0.8, 0], fov: 28 },
    { t: s6 - 0.1, az: 2, el: 3, d: 40, cel: [0, Y - 0.8, 0], fov: 28 },
    { t: s6 + 0.7, az: 0, el: 3, d: 46, cel: [0, Y - 5.0, 0], fov: 28 },
    { t: T(6, 'weź') - 0.3, az: -2, el: 3, d: 45, cel: [0, Y - 5.0, 0], fov: 28 },
    { t: T(6, 'samą'), az: 0, el: 3, d: 40, cel: [0, Y - 0.4, 0], fov: 28 },
    { t: S(7) + 0.4, az: 3, el: 3, d: 38, cel: [0, Y - 0.4, 0], fov: 28 },
  ]
  const srP = (t: number) => ((Math.max(0, l4(t)) + 1920) / 2 - 960) / 1920
  const st3 = (t: number): St[] => {
    const dt = t - WLA
    return dt < 0.12 ? [null, null, null, null, null] : dt < 1.7 ? ['g', 'y', 'y', 'y', 'y'] : dt < 1.95 ? [null, 'y', 'y', 'y', 'y'] : dt < 2.2 ? [null, null, null, null, null] : ZLE
  }
  const p3 = (czer: boolean): Poza => (d, t) => {
    panel(d, st3(t))
    lcd(d, t < WLA + 0.3 ? null : czer ? ZLCD : { logo: true })
    d.etykiety({ wystaje: 0.6, druk: 'puste' })
    const c = wBok(lot(t, k3), srP(t))
    return { kadr: c, ust: (czer ? czerwono : jasno)(cien(c)) }
  }
  B.ujecie({ od: s3 - 0.2, doo: WLA + 0.6, sc: lewa(l3), poza: pW })
  B.ujecie({ od: L4, sc: prawa(l4), poza: p3(false) })
  B.ujecie({ od: POWR, krag: { p: LED(1), dl: 0.4 }, poza: p3(true) })
  linia(l3, s3 - 0.2, s3 + 0.4)
  linia(l4, L4, WLA + 0.5)
  B.N.push({
    od: L4,
    doo: WLA + 0.34,
    el: (t) => {
      const n = Math.round(30 * (1 - k(t, L4 + 0.06, WLA - 0.04, (v) => v)))
      const we = k(t, L4, L4 + 0.2, SPR) * (1 - k(t, WLA + 0.1, WLA + 0.3, IN))
      return (
        <div style={{ position: 'absolute', left: Math.min(1660, l4(t)), top: 540, transform: `translate(-50%,-50%) scale(${we})`, width: 420, height: 250, borderRadius: 34, background: '#FFFFFF', border: `5px solid ${TUSZ}`, boxSizing: 'border-box', display: 'flex', alignItems: 'baseline', justifyContent: 'center', fontFamily: FONT, fontSize: 190, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: '236px', color: TUSZ, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
          {n}
          <span style={{ fontSize: 90, letterSpacing: 0, marginLeft: 16 }}>s</span>
        </div>
      )
    },
  })
  B.napis('wyłącznik z tyłu', T(3, 'wyłącz') - 0.06, L4 + 0.1)
  B.napis('pół minuty bez prądu', T(3, 'pół') - 0.04, WLA - 0.04)
  B.dz('wysun', s3 + 0.1, 0.5)
  B.dz('przelacznik', WYL, 1)
  for (let i = 0; i < 4; i++) B.dz('licznik', L4 + 0.24 + i * ((WLA - L4 - 0.2) / 4), 0.3)
  B.dz('przelacznik', WLA, 1)
  B.dz('prad', WLA + 0.1, 0.4)
  B.dz('lampka', POWR, 1)
  B.dz('uderzenie', POWR + 0.06, 0.8)

  // ═════ 4–5. Głowica wychodzi z prześwietlonej drukarki, linia porównuje ją z oryginalną ═════
  const FOTO = (x: number, ry = -0.28): Stan => ({ poz: [x, Y, 0], ry: Math.PI + ry, rx: 1.12 })
  const XG = 8.7
  const l5a = wPrawo(spr - 0.06, spr + 0.52)
  const l5b = wPrawo(zam - 0.1, zam + 0.56)
  const l5c = wPrawo(ory5 - 0.16, zeb - 0.02)
  const l5d = wLewo(s6 - 0.12, s6 + 0.42)
  const zamPrecz = (t: number) => k(t, zeb + 0.16, zeb + 0.62, IN)
  /** zamiennik: z drukarki na środek, w lewo, a po porównaniu poza kadr */
  const stZ = (t: number): Stan => {
    const u = k(t, WYJ, JEST, IOQ)
    const s = miedzy({ poz: DOM, ry: 0, rx: 0 }, FOTO(0), u)
    s.poz[2] += 16 * Math.sin(Math.PI * k(t, WYJ, WYJ + 0.8, IO)) * (1 - u)
    s.poz[0] += -XG * k(t, PORR - 0.1, PORR + 0.46, IOQ) - 30 * zamPrecz(t)
    s.ry! += 0.16 * Math.sin((t - JEST) * 0.9) * u
    return s
  }
  const stO = (t: number): Stan => {
    const s = FOTO(lerp(30, XG, k(t, PORR, PORR + 0.56, OUT)), 0.28)
    s.ry! += 0.14 * Math.sin((t - PORR) * 0.9)
    return s
  }
  const [XC, XZ] = ['#C81410', '#0C7A3A']
  /** x = co jest prześwietlone: 1 = zamiennik, 2 = obie głowice */
  const p4 = (x: 0 | 1 | 2): Poza => (d, t) => {
    const c = lot(t, k3)
    const ucieka = k(t, WYJ + 0.3, JEST - 0.1, IN)
    if (ucieka < 1) {
      panel(d, ZLE)
      lcd(d, ZLCD)
      d.etykiety({ wystaje: 0.6, druk: 'puste' })
      przeswietl(d, [d.g])
      d.g.position.y = -46 * ucieka
    } else d.g.visible = false
    const a = postaw(d, 0, stZ(t))
    if (x) przeswietl(d, [a.g], { kol: XC, a: 0.3, b: 0.75 })
    if (zamPrecz(t) >= 1) a.g.visible = false
    if (t > PORR - 0.05) {
      const b = postaw(d, 1, stO(t))
      if (x === 2) przeswietl(d, [b.g], { kol: XZ, a: 0.3, b: 0.75 })
    }
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, klucz: LEWE }) }
  }
  const pZ = p4(0)
  B.ujecie({ od: spr - 0.06, sc: lewa(l5a), poza: pZ })
  B.ujecie({ od: zam - 0.1, sc: lewa(l5b), poza: p4(1) })
  B.ujecie({ od: ory5 - 0.16, sc: lewa(l5c), poza: p4(2) })
  linia(l5a, spr - 0.1, spr + 0.56)
  linia(l5b, zam - 0.12, zam + 0.6)
  linia(l5c, ory5 - 0.2, zeb + 0.02)
  linia(l5d, s6 - 0.14, s6 + 0.46)
  B.podpis('zamiennik', (t) => naGl(stZ(t), [0, 0.2, 2]), zam - 0.04, zeb + 0.02, 0, 230, { poza: pZ, tlo: CZERW, kol: '#FFFFFF' })
  B.napis('zamiennik nie zadziała', zad - 0.06, s5 - 0.1)
  B.podpis('oryginalna głowica Zebry', (t) => naGl(stO(t), [0, 0.2, 2]), ory5 + 0.4, s6 - 0.12, 0, 230, { poza: pZ, tlo: ZIEL, kol: '#FFFFFF' })
  B.dz('skaner', spr, 0.35)
  B.dz('szum', WYJ + 0.2, 0.6)
  B.dz('klik', WYJ, 0.6)
  B.dz('skaner', zam, 0.35)
  B.dz('lampka', zam + 0.3, 0.7)
  B.dz('wysun', PORR + 0.2, 0.7)
  B.dz('skaner', ory5 - 0.1, 0.35)
  B.dz('lampka', ory5 + 0.5, 0.8)
  B.dz('szum', zeb + 0.3, 0.5)

  // ═════ 6. Dwie wersje: 203 i 300 dpi; nowa ma być taka sama jak poprzednia ═════
  const s7 = S(7)
  const dwie = T(6, 'dwie')
  const dw = T(6, 'dwieście')
  const trz = T(6, 'trzysta')
  const wez = T(6, 'weź')
  const sam = T(6, 'samą')
  const l6: F = (t) => (t < trz - 0.2 ? lerp(LG, 1010, k(t, dw - 0.14, trz - 0.2, (v) => v)) : lerp(1010, PG, k(t, trz - 0.2, T(6, 'depei') + 0.1, (v) => v)))
  const y6: F = (t) => lerp(LG, 1110, k(t, sam - 0.06, sam + 0.62, PRZ))
  const stL = (t: number): Stan => {
    const s = FOTO(lerp(-30, -XG, k(t, s6 + 0.1, dwie + 0.3, OUT)), -0.28)
    s.ry! += 0.12 * Math.sin((t - s6) * 0.9)
    return s
  }
  const p6 = (x: boolean): Poza => (d, t) => {
    const c = lot(t, k3)
    d.g.visible = false
    const a = postaw(d, 0, stL(t))
    const b = postaw(d, 1, stO(t))
    if (x) przeswietl(d, [a.g, b.g], { kol: XZ, a: 0.3, b: 0.75 })
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, klucz: LEWE }) }
  }
  const p6n = p6(false)
  B.ujecie({ od: s6 - 0.12, sc: prawa(l5d), poza: p6n })
  B.ujecie({ od: sam - 0.08, sc: nad(y6), poza: p6(true) })
  linia(l6, dw - 0.16, T(6, 'depei') + 0.14)
  linia(y6, sam - 0.08, sam + 0.66, false)
  B.N.push({
    od: s6 + 0.3,
    doo: s7 + 0.4,
    poza: p6n,
    el: (t, c) => {
      const wy = k(t, wez - 0.34, wez + 0.02, IN)
      const px = [stL(t), stO(t)].map((s) => naEkran(c, s.poz))
      const wyn = 1 - k(t, s7 - 0.24, s7 - 0.1, IN)
      return (
        <>
          <Probka x={px[0][0]} y={758} w={330} n={8} lin={l6(t)} dy={760 * wy} />
          <Probka x={px[1][0]} y={758} w={330} n={12} lin={l6(t)} dy={760 * wy} />
          <Plytka x={px[0][0]} y={488} we={k(t, dw - 0.04, dw + 0.22, SPR)} wy={k(wy, 0, 0.5)} rozm={66}>203 dpi</Plytka>
          <Plytka x={px[1][0]} y={488} we={k(t, trz - 0.04, trz + 0.22, SPR)} wy={k(wy, 0, 0.5)} rozm={66}>300 dpi</Plytka>
          <Plytka x={px[0][0]} y={1010} we={k(t, dw + 0.4, dw + 0.62, SPR)} wy={k(wy, 0, 0.5)} rozm={46}>8 punktów na milimetr</Plytka>
          <Plytka x={px[1][0]} y={1010} we={k(t, trz + 0.42, trz + 0.64, SPR)} wy={k(wy, 0, 0.5)} rozm={46}>12 punktów na milimetr</Plytka>
          <Plytka x={px[0][0]} y={px[0][1] + 210} we={k(t, T(6, 'była') - 0.12, T(6, 'była') + 0.14, SPR) * wyn}>poprzednia</Plytka>
          <Plytka x={px[1][0]} y={px[1][1] + 210} we={k(t, wez + 0.1, wez + 0.36, SPR) * wyn}>nowa</Plytka>
        </>
      )
    },
  })
  B.napis('dwie wersje głowicy', dwie - 0.06, wez - 0.3)
  B.napis('ta sama rozdzielczość', T(6, 'taką') - 0.02, s7 - 0.14)
  B.dz('skaner', s6, 0.3)
  B.dz('wysun', dwie + 0.1, 0.6)
  B.dz('licznik', dw + 0.1, 0.5)
  B.dz('licznik', trz + 0.1, 0.5)
  B.dz('szum', wez - 0.1, 0.5)
  B.dz('skaner', sam, 0.35)
  B.dz('lampka', sam + 0.4, 0.8)

  // ═════ 7. Oryginalna, a błąd zostaje: kabel głowicy luźny albo uszkodzony ═════
  const s8 = S(8)
  const kab7 = T(7, 'kabel')
  const luz = T(7, 'luźny')
  const usz = T(7, 'uszkodzony')
  const MOC = s8 + 0.5
  const l7 = wPrawo(s7 - 0.18, s7 + 0.4)
  const l7x = wPrawo(usz - 0.12, usz + 0.56)
  const st7 = (t: number): Stan => ({ poz: [2.4, Y, 0], ry: Math.PI + 0.44 + 0.1 * Math.sin((t - s7) * 0.8), rx: -0.72 })
  const DROGA7: V3[] = [[1.0, 1.0, -4.0], [3.6, 1.1, -5.6], [7.4, 1.0, -5.2], [11, 1.4, -3.4], [16, 2, -1.6], [26, 3, 0]]
  const PRZERWA = 0.36 // tu pękł przewód
  const WPI = T(7, 'oryginalna') + 0.42 // wtyczka wchodzi do gniazda
  const wys7 = (t: number) => 9 * (1 - k(t, s7 + 0.1, WPI, Easing.bezier(0.3, 0, 0.6, 1))) + 1.05 * k(t, luz - 0.14, luz + 0.1, OUT) * (1 - k(t, usz - 0.34, usz - 0.14, IN))
  const droga7 = (t: number) => DROGA7.map((p) => naGl(st7(t), [p[0], p[1], p[2] - Math.max(0, wys7(t) - 1.05)]))
  const k7: Kl[] = [
    { t: s7 - 0.18, az: 10, el: 6, d: 46, cel: [0, Y - 0.4, 0], fov: 28 },
    { t: T(7, 'winny'), az: 2, el: 6, d: 40, cel: [-0.6, Y - 0.6, 0], fov: 28 },
    { t: luz - 0.06, az: -4, el: 7, d: 29, cel: [1, Y - 0.4, 2], fov: 28 },
    { t: usz - 0.2, az: -5, el: 7, d: 28, cel: [0.6, Y - 0.4, 2], fov: 28 },
    { t: usz + 0.4, az: -4, el: 7, d: 31, cel: [-2.6, Y - 0.6, 2], fov: 28 },
    { t: s8 + 0.5, az: 0, el: 7, d: 33, cel: [-3, Y - 0.6, 2], fov: 28 },
  ]
  const p7 = (x: boolean): Poza => (d, t) => {
    const c = lot(t, k7)
    d.g.visible = false
    const s = st7(t)
    const a = postaw(d, 0, s)
    const C = kabel(d, 0, s, droga7(t), { wys: wys7(t), bok: [0.05, 0.36, 0.1], opaski: [0.05, 0.24, 0.55] })
    if (x) {
      przeswietl(d, [a.g, ...a.zyly.map((q) => q.m)], { a: 0.1, b: 0.6 })
      przeswietl(d, [...a.wiazki, ...a.opaski].map((q) => q.m), { a: 0.24, b: 0.6 })
      const R: [number, number, number][] = [[0, 0, 1], [1, 0, PRZERWA - 0.012], [1, PRZERWA + 0.012, 1]]
      R.forEach(([n, u, v], j) => {
        a.rdzenie[j].ustaw(wycinek(C[n], u, v, 16))
        a.rdzenie[j].m.visible = true
        if (n) a.mRdz[j].color.set(CZERW)
      })
    }
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, klucz: LEWE }) }
  }
  const p7n = p7(false)
  const naKablu = (u: number) => (t: number): V3 => {
    const cc = krzywa(droga7(t).map((q) => [q[0] + 0.05, q[1] + 0.36, q[2] + 0.1] as V3))
    return cc.getPointAt(u).toArray() as V3
  }
  B.ujecie({ od: s7 - 0.18, sc: lewa(l7), poza: p7n })
  B.ujecie({ od: usz - 0.14, sc: lewa(l7x), poza: p7(true) })
  linia(l7, s7 - 0.2, s7 + 0.44)
  linia(l7x, usz - 0.16, usz + 0.6)
  B.podpis('oryginalna głowica', (t) => naGl(st7(t), [-4.6, 0.4, 0.6]), T(7, 'oryginalna') - 0.06, kab7 - 0.2, 250, -270, { poza: p7n, tlo: ZIEL, kol: '#FFFFFF' })
  B.podpis('kabel głowicy', naKablu(0.2), kab7 - 0.06, luz - 0.16, -60, 190, { poza: p7n })
  B.podpis('luźna wtyczka', (t) => naGl(st7(t), [-0.6, 1.0, -1.35]), luz + 0.02, usz - 0.16, 330, 290, { poza: p7n })
  B.podpis('uszkodzony przewód', naKablu(PRZERWA), usz + 0.24, s8 - 0.3, 60, 220, { poza: p7n, tlo: CZERW, kol: '#FFFFFF' })
  B.dz('skaner', s7 - 0.1, 0.35)
  B.dz('szum', s7 + 0.4, 0.4)
  B.dz('wtyczka', WPI, 0.9)
  B.dz('klik', kab7, 0.4)
  B.dz('wysun', luz, 0.6)
  B.dz('wtyczka', usz - 0.16, 0.8)
  B.dz('skaner', usz, 0.35)
  B.dz('lampka', usz + 0.3, 0.8)

  // ═════ 8. Linia wraca do diody STATUS i zapala ją na zielono: GOTOWE ═════
  const s9 = S(9)
  const zie = T(8, 'zielony')
  const ODJ = Z230 ? zie + 0.04 : T(8, 'drukarka') - 0.1 // kamera odjeżdża od panelu
  const NAJ = Z230 ? T(8, 'komunikat') + 0.1 : zie - 0.06 // kamera przy panelu
  const WG = ODJ + (Z230 ? 0.46 : 0.56)
  const L9 = s9 + (Z230 ? 0.2 : 0.06)
  const gl9 = T(9, 'głowicę')
  const kb9 = T(9, 'kabel')
  const wym = T(9, 'wymienisz')
  const zgl = T(9, 'zgłoś')
  const k8: Kl[] = [
    { t: s8 - 0.3, az: -26, el: 7, d: 88, cel: [0, 16, 0], fov: 28 },
    { t: MOC + 0.16, az: -14, el: 6, d: 80, cel: [-1, 16.4, 0], fov: 28 },
    { t: NAJ, az: -7, el: 4, d: DB * 1.08, cel: ED, fov: 28 },
    { t: ODJ, az: 3, el: 4, d: DB, cel: ED, fov: 28 },
    { t: WG, az: 24, el: 7, d: 108, cel: [0, 21.6, 0], fov: 28 },
    { t: L9 + 0.1, az: 30, el: 7, d: 106, cel: [0, 21.6, 0], fov: 28 },
    { t: gl9 + 0.36, az: 38, el: 11, d: 58, cel: [1.4, 14.8, 10], fov: 28 },
    { t: zgl + 0.4, az: 46, el: 12, d: 50, cel: [1.2, 14.8, 10], fov: 28 },
  ]
  const xM = naEkran(lot(MOC, k8), LED(0))[0]
  const l8: F = (t) => (t < MOC ? lerp(PG, xM, k(t, s8 - 0.26, MOC, Easing.bezier(0.4, 0, 0.8, 0.8))) : lerp(xM, LG, k(t, MOC, MOC + 0.22, OUT)))
  const w8 = haslo({ tx: 'GOTOWE', ref: lot((WG + L9) / 2, k8, { dryf: 0 }), gora: GORA200, szer: 0.7 })
  const p8 = (ziel: boolean): Poza => (d, t) => {
    const c = lot(t, k8)
    panel(d, ziel ? GOTOWA : ZLE)
    lcd(d, ziel ? RDY : ZLCD)
    const p = bieg(t, ODJ - 0.1, L9 + 1.2, 12)
    d.etykiety({ posuw: p, wystaje: Math.min(14, 0.6 + p), druk: p > 0 ? 'druk' : 'puste', ugiecie: 0.85 })
    const u8 = ziel ? oknoSlowa(t, WG, L9 + 0.02) : 0
    if (u8 > 0.003) w8(d, c, u8, '#FFFFFF')
    return { kadr: c, ust: ziel ? zalane(ZIEL, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: s8 - 0.28, sc: prawa(l8), poza: p8(false) })
  const pG = p8(true)
  B.ujecie({ od: MOC, krag: { p: LED(0), dl: 0.44 }, poza: pG })
  linia(l8, s8 - 0.3, MOC + 0.26)
  if (Z230) B.napis('drukarka gotowa', T(8, 'printer') - 0.06, T(8, 'świeci') - 0.12)
  B.podpis('tylko zielony STATUS', LED(0), Z230 ? T(8, 'świeci') - 0.04 : zie - 0.08, ODJ - 0.02, Z230 ? 470 : 330, Z230 ? -130 : -215, { poza: pG })
  B.dz('skaner', s8 - 0.2, 0.35)
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.06, 1)
  B.dz('uderzenie', WG + 0.04, 0.9)
  B.dz('druk', ODJ, 0.4, { dl: L9 + 0.5 - ODJ })

  // ═════ 9. Ostatni przejazd: głowica i kabel w prześwietlonej drukarce, wymiana w serwisie ═════
  const l9 = wPrawo(L9, L9 + 0.56)
  const DOMs = wDrukarce(0)
  const DROGA9: V3[] = [[1.3, 13.7, 11.8], [-0.8, 14.6, 9.4], [-2.8, 16, 6.6], [-4.4, 16.6, 4.4]]
  B.ujecie({
    od: L9,
    sc: lewa(l9),
    poza: (d, t) => {
      const c = lot(t, k8)
      panel(d, GOTOWA)
      lcd(d, RDY)
      const p = bieg(t, ODJ - 0.1, L9 + 1.2, 12)
      d.etykiety({ posuw: p, wystaje: Math.min(14, 0.6 + p), druk: 'druk', ugiecie: 0.85 })
      postaw(d, 0, DOMs)
      kabel(d, 0, DOMs, DROGA9, { bok: [0, 0.34, 0.1] })
      przeswietl(d, [d.g], { a: 0.03, b: 0.5, bez: [d.wydruk.g] })
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  const pK: Poza = (_, t) => { const c = lot(t, k8); return { kadr: c, ust: jasno(cien(c)) } }
  linia(l9, L9 - 0.02, L9 + 0.6)
  B.podpis('głowica', naGl(DOMs, [5.6, 0.2, 1.8]), gl9 + (Z230 ? 0.22 : 0.06), zgl - 0.16, 330, 200, { poza: pK })
  B.podpis('kabel głowicy', [-2.2, 15.6, 7.4], kb9 - 0.04, zgl - 0.16, -400, -110, { poza: pK })
  B.napis('wymiana w serwisie', wym - 0.06, zgl - 0.14)
  B.dz('skaner', L9 + 0.06, 0.35)
  B.dz('klik', gl9 + 0.1, 0.6)
  B.dz('klik', kb9, 0.6)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: DOM })
  return q
}

export const Zt220NieoryginalnaGlowica = utworzFilm('ZT220', film)
export const Zt230NieoryginalnaGlowica = utworzFilm('ZT230', film)
