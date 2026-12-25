import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type Ustawienia, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { wysun } from './Docisk'
import { CZERW, IOQ, bieg, jasno, lot, type Kl } from './Film'
import { ET_X, PODKLAD, SKOK, SZER, WALEK, plotno, tekstura, type Drukarka, type Tasma } from './model'
import { GORA200, GOTOWA, RDY } from './Zestaw200'
import { ZIEL, ZOLTE, cien, czyscGlowice, czyscWalek, haslo, oknoSlowa, otwarta, panel, przesunTasme, samaGlowica, scenaKoncowa, startPrzyciskiem, tylkoPustka, utworzFilm, wBok, zalane, type Budowa, type Koniec } from './Zestaw'
import type { Poza } from './Zasoby'

// ZT220 i ZT230: białe pionowe linie na etykietach (diody bez błędu, usterkę widać tylko na wydruku).
// Motyw: biała linia jako wycieraczka. Linia z wydruku staje w całym kadrze, przejeżdża od brzegu do brzegu i zostawia za sobą następną scenę.
// W spoczynku linie stoją na tle, za drukarką: trzy na początku, dwie znikają pod patyczkiem, ostatnia spada z kadru przed zielenią.
// W ostatniej scenie jedna wraca zawsze w to samo miejsce i wyjeżdża dopiero razem z głowicą.

const ATR = '#14191D' // czerń wydruku
const STAL = '#8FA2AF' // tło, na którym widać białą linię
/** trzy punkty głowicy, które nie grzeją (cm w poprzek drukarki), i pół szerokości linii na etykiecie */
const X3 = [-1.5, 1.2, 5.4]
const GRL = 0.085
const KAT = -0.5
const PY = -0.345
const PZ = 8.4
/** wysokość i głębokość rzędu punktów przy podniesionej głowicy */
const RY = 12.75 + PY * Math.cos(KAT) - PZ * Math.sin(KAT)
const RZ = 8.6 + PY * Math.sin(KAT) + PZ * Math.cos(KAT)
const PKT = (i: number): V3 => [X3[i], RY, RZ]

// ───────────────────────── wydruk z liniami ─────────────────────────

/** etykieta z dużą czarną powierzchnią: brak druku w jednej kolumnie widać od razu */
const rysujEtykiete = () => {
  const SK = 150
  const [W, HH] = [SZER * SK, SKOK * SK]
  const kn = plotno(W, HH)
  const c = kn.getContext('2d')!
  c.fillStyle = PODKLAD
  c.fillRect(0, 0, W, HH)
  const m = 0.2 * SK
  c.save()
  c.shadowColor = 'rgba(70,50,10,.45)'
  c.shadowBlur = 5
  c.fillStyle = '#FBFBF8'
  c.beginPath()
  c.roundRect(m, 0.15 * SK, W - 2 * m, HH - 0.3 * SK, 0.16 * SK)
  c.fill()
  c.restore()
  const L = m + 0.3 * SK
  const R = W - L
  c.fillStyle = '#121417'
  c.fillRect(L, 0.42 * SK, R - L, 2.35 * SK)
  c.fillStyle = '#FBFBF8'
  c.font = `800 ${1.02 * SK}px InterHC, Inter, Arial, sans-serif`
  c.fillText('REGAŁ 12', L + 0.36 * SK, 1.96 * SK)
  c.textAlign = 'right'
  c.fillText('B7', R - 0.36 * SK, 1.96 * SK)
  c.fillStyle = '#121417'
  const KR: number[] = []
  let x = 5
  for (let i = 0; i < 75; i++) KR.push(1 + ((x = (x * 37 + 11) % 103) % 4))
  const j = (R - L) / KR.reduce((a, b) => a + b, 0)
  let u = L
  KR.forEach((g, i) => {
    if (i % 2 === 0) c.fillRect(u, 3.0 * SK, g * j, 1.25 * SK)
    u += g * j
  })
  c.fillRect(L, 4.48 * SK, R - L, 0.48 * SK)
  return tekstura(kn, true)
}
const rysujCzern = () => {
  const kn = plotno(8, 8)
  const c = kn.getContext('2d')!
  c.fillStyle = '#000000'
  c.fillRect(0, 0, 8, 8)
  return tekstura(kn, true)
}

const ILE = 200
const KROK = 0.06
type Dodane = {
  et: THREE.Texture
  czern: THREE.Texture
  lin: Map<Tasma, { value: THREE.Vector4[] }>
  tlo: THREE.Mesh
  uL: { value: THREE.Vector4[] }
  rzad: THREE.InstancedMesh
  brud: THREE.Group[]
  film: THREE.Mesh
  spal: THREE.Group
  przod: THREE.Mesh[]
}
const DODANE = new WeakMap<Drukarka, Dodane>()
const dodane = (d: Drukarka): Dodane => {
  const j = DODANE.get(d)
  if (j) return j
  // brak druku w kolumnach: w shaderze etykiety czerń wzdłuż linii zamienia się w papier
  const lin = new Map<Tasma, { value: THREE.Vector4[] }>()
  for (const w of [d.wydruk, ...d.tasmy.slice(0, 3)]) {
    const u = { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, -1e6, 1e6)) }
    const m = (w as unknown as { matG: THREE.MeshStandardMaterial }).matG
    const przed = m.onBeforeCompile
    const klucz = m.customProgramCacheKey.call(m)
    m.onBeforeCompile = (sh, r) => {
      przed.call(m, sh, r)
      sh.uniforms.uLin3 = u
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec4 uLin3[3];\nvoid main() {').replace(
        '#include <color_fragment>',
        `{ float lpf = fwidth(vMapUv.x) * ${SZER.toFixed(2)} * .7;
           float lq = vMapUv.y * ${SKOK.toFixed(3)};
           float lt = 1. - smoothstep(.05, .5, dot(diffuseColor.rgb, vec3(.2126, .7152, .0722)));
           for (int i = 0; i < 3; i++) if (uLin3[i].y > 0.) {
             float lx = abs(vMapUv.x - uLin3[i].x) * ${SZER.toFixed(2)};
             float lm = min(1., uLin3[i].y / lpf) * (1. - smoothstep(uLin3[i].y, uLin3[i].y + lpf, lx)) * step(uLin3[i].z, lq) * step(lq, uLin3[i].w);
             diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.965, .965, .94), lm * lt);
           } }
        #include <color_fragment>`
      )
    }
    m.customProgramCacheKey = () => `${klucz}|biale-linie-200`
    m.needsUpdate = true
    lin.set(w, u)
  }
  // linie na tle kadru: stoją za drukarką i za wielkim słowem
  const uL = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(-99, 0, 0, 1080)) }
  const uR = { value: new THREE.Vector2(1920, 1080) }
  const tlo = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms: { uL, uR },
      vertexShader: 'void main(){ gl_Position = vec4(position.xy * 2., .99999, 1.); }',
      fragmentShader: `uniform vec4 uL[4]; uniform vec2 uR;
        void main(){
          float sk = 1920. / uR.x;
          vec2 p = vec2(gl_FragCoord.x, uR.y - gl_FragCoord.y) * sk;
          float a = 0.;
          for (int i = 0; i < 4; i++) a = max(a, (1. - smoothstep(uL[i].y - sk * .5, uL[i].y + sk * .5, abs(p.x - uL[i].x))) * step(.01, uL[i].y) * step(uL[i].z, p.y) * step(p.y, uL[i].w));
          if (a < .004) discard;
          gl_FragColor = vec4(1., 1., 1., a);
        }`,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    })
  )
  tlo.frustumCulled = false
  tlo.renderOrder = -6
  tlo.onBeforeRender = (r) => {
    const c = r.getRenderTarget()
    if (c) uR.value.set(c.width, c.height)
  }
  // rząd punktów grzejnych na brązowym pasku (w głowicy są jeszcze gęściej)
  const rzad = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }), ILE)
  rzad.frustumCulled = false
  const M = new THREE.Matrix4()
  for (let i = 0; i < ILE; i++) rzad.setMatrixAt(i, M.makeScale(0.023, 0.01, 0.042).setPosition(-3 + i * KROK, PY, PZ))
  // zaschnięty brud na trzech punktach
  const mBrud = new THREE.MeshStandardMaterial({ color: '#0F0C0A', roughness: 0.95 })
  const kula = new THREE.SphereGeometry(1, 22, 14)
  const brud = X3.map((x, n) => {
    const g = new THREE.Group()
    for (const [a, b, r, q] of [[0, 0.01, 0.07, 1.5], [0.05, -0.07, 0.045, 1.2], [-0.045, 0.08, 0.04, 1.4], [0.02, 0.14, 0.028, 1]]) {
      const m = new THREE.Mesh(kula, mBrud)
      m.scale.set(r, 0.022, r * q)
      m.position.set(a, 0, b)
      g.add(m)
    }
    g.position.set(x, PY, PZ)
    g.rotation.y = 0.5 + n * 1.3
    return g
  })
  // spalony punkt: czarny ślad i jasny pierścień wokół
  const spal = new THREE.Group()
  const slad = new THREE.Mesh(kula, new THREE.MeshStandardMaterial({ color: '#0A0908', roughness: 1 }))
  slad.scale.set(0.05, 0.02, 0.075)
  const krag = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.017, 10, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }))
  krag.position.y = -0.012
  spal.add(slad, krag)
  spal.position.set(X3[2], PY, PZ)
  d.glowica.add(rzad, ...brud, spal)
  // mokra warstwa alkoholu na wałku
  const film = new THREE.Mesh(
    new THREE.CylinderGeometry(0.765, 0.765, 1, 64, 1, true).rotateZ(Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ color: '#A9C4D2', transparent: true, opacity: 0.32, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false })
  )
  // dolna część linii: zwisa z punktu głowicy, przed jej obudową
  const przod = X3.map(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3))
    g.setIndex([0, 1, 2, 2, 1, 3])
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false, side: THREE.DoubleSide }))
    m.frustumCulled = false
    return m
  })
  d.g.add(tlo, film, ...przod)
  const n: Dodane = { et: rysujEtykiete(), czern: rysujCzern(), lin, tlo, uL, rzad, brud, film, spal, przod }
  const zeruj = () => {
    for (const u of lin.values()) for (const v of u.value) v.set(0, 0, -1e6, 1e6)
    tlo.visible = rzad.visible = film.visible = spal.visible = false
    for (const g of [...brud, ...przod]) g.visible = false
    ;(d.tasmy[0] as unknown as { matG: THREE.MeshStandardMaterial }).matG.roughness = 0.62
  }
  zeruj()
  d.poZeruj.push(zeruj)
  DODANE.set(d, n)
  return n
}
/** nadruk z czarnym polem na taśmie w i białe linie na wybranych punktach; od[i] = od którego centymetra taśmy linia jest na wydruku */
const zLiniami = (d: Drukarka, w: Tasma, od: (number | null)[], tx: 'et' | 'czern' = 'et', x0 = ET_X, gr = GRL) => {
  const q = dodane(d)
  ;(w as unknown as { matG: THREE.MeshStandardMaterial }).matG.map = q[tx]
  od.forEach((a, i) => a !== null && q.lin.get(w)!.value[i].set((X3[i] - x0) / SZER, gr, a, 1e6))
}
type Ln = [x: number, pol?: number, y0?: number, y1?: number]
/** linie na tle kadru, w pikselach */
const naTle = (d: Drukarka, L: Ln[]) => {
  const { tlo, uL } = dodane(d)
  tlo.visible = true
  uL.value.forEach((v, i) => (L[i] ? v.set(L[i][0], L[i][1] ?? 7, L[i][2] ?? 0, L[i][3] ?? 1080) : v.set(-99, 0, 0, 1080)))
}
/** punkt świata na płaszczyźnie z = const, który w kadrze c wypada w pikselu (px, py) */
const podPikselem = (c: Kadr, px: number, py: number, z: number): V3 => {
  const cam = new THREE.PerspectiveCamera(c.fov ?? 28, 1920 / 1080, 1, 400)
  cam.position.set(...c.poz)
  cam.up.set(...(c.gora ?? [0, 1, 0]))
  cam.lookAt(new THREE.Vector3(...c.cel))
  cam.updateMatrixWorld()
  const v = new THREE.Vector3(px / 960 - 1, 1 - py / 540, 0.5).unproject(cam).sub(cam.position)
  const s = (z - c.poz[2]) / v.z
  return [c.poz[0] + v.x * s, c.poz[1] + v.y * s, z]
}
/** linia przez cały kadr, która przechodzi przez punkt głowicy i (dx = przesunięcie głowicy w cm, wx = wychylenie w px, y0 = górny koniec w px) */
const zPunktu = (d: Drukarka, c: Kadr, i: number, o: { dx?: number; wx?: number; y0?: number; pol?: number } = {}): Ln => {
  const { dx = 0, wx = 0, y0 = 0, pol = 7 } = o
  const [x0, py] = naEkran(c, [X3[i] + dx, RY, RZ])
  const x = x0 + wx
  const m = dodane(d).przod[i]
  const gora = Math.max(py, y0)
  m.visible = gora < 1080
  if (m.visible) {
    const P = m.geometry.attributes.position as THREE.BufferAttribute
    ;[[x - pol, gora], [x + pol, gora], [x - pol, 1100], [x + pol, 1100]].forEach(([a, b], n) => P.setXYZ(n, ...podPikselem(c, a, b, RZ + 0.05)))
    P.needsUpdate = true
  }
  return [x, pol, y0]
}
const ZAR = new THREE.Color('#FF9424')
const ZIMNY = new THREE.Color('#6B4527')
const MARTWY = new THREE.Color('#111417')
/** rząd punktów: moc(x) = jak mocno grzeje punkt w miejscu x (cm); punkty z listy chore nie grzeją */
const punkty = (d: Drukarka, moc: (x: number) => number, chore: number[]) => {
  const { rzad } = dodane(d)
  rzad.visible = true
  const c = new THREE.Color()
  for (let i = 0; i < ILE; i++) {
    const x = -3 + i * KROK
    rzad.setColorAt(i, chore.some((q) => Math.abs(x - X3[q]) < 0.031) ? MARTWY : c.copy(ZIMNY).lerp(ZAR, clamp01(moc(x))))
  }
  rzad.instanceColor!.needsUpdate = true
}

// ───────────────────────── wycieraczka ─────────────────────────

/** przejazd linii przez cały kadr: a = start, kier 1 = w prawo, -1 = w lewo */
type Przejazd = { a: number; dl: number; kier: 1 | -1 }
const [LE, PR] = [-14, 1934]
const xW = (w: Przejazd, t: number) => {
  const u = k(t, w.a, w.a + w.dl, IO)
  return w.kier > 0 ? lerp(LE, PR, u) : lerp(PR, LE, u)
}
/** nowa scena jest tam, gdzie linia już przejechała */
const zaLinia = (w: Przejazd) => (t: number) => {
  if (t >= w.a + w.dl) return null
  const x = Math.max(0, Math.min(1920, xW(w, t)))
  if (w.kier > 0) return x < 0.5 ? 'M0 0Z' : `M0 0H${x.toFixed(1)}V1080H0Z`
  return x > 1919.5 ? 'M0 0Z' : `M${x.toFixed(1)} 0H1920V1080H${x.toFixed(1)}Z`
}
/** linia na tle: po przejeździe (koniec w chwili e przy brzegu z) staje w x, przed następnym (start w chwili a) wraca do brzegu na */
const postoj = (t: number, e: number, z: number, x: number, a: number, na: number) => lerp(lerp(z, x, k(t, e, e + 0.34, OUT)), na, k(t, a - 0.2, a, IN))

/** mała etykieta: jedna z piętnastu */
const Mala: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(3)})`}>
    <rect x={-66} y={-36} width={132} height={72} rx={7} fill="#FFFFFF" style={{ filter: 'drop-shadow(0 5px 9px rgba(19,32,43,.28))' }} />
    <rect x={-58} y={-28} width={116} height={30} fill="#121417" />
    {[0, 5, 12, 16, 25, 30, 38, 46, 50, 59, 66, 71, 80, 87, 92, 101, 108].map((q, i) => <rect key={q} x={-58 + q} y={8} width={[4, 2, 6, 3][i % 4]} height={20} fill="#121417" />)}
  </g>
)

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  const Z230 = H.w === 'ZT230'
  const L0 = H.LED(0)
  const MOC = s8 + 0.5
  const gotowa = (d: Drukarka) => {
    panel(d, GOTOWA)
    if (Z230) d.lcd(RDY)
  }
  const spod = (c: Kadr, tlo: string): Ustawienia => zalane(tlo, { ...cien(c), podloga: false, cienR: 12, cienCel: [2.7, 16.4, 16.2], klucz: [8, 18, 46], niebo: 1.2, otoczenie: 0.55 })

  // ── przejazdy linii
  const ety1 = T(1, 'etykietach')
  const otw = T(3, 'otwórz')
  const lad = T(4, 'ładunek')
  const wyd = T(7, 'wydrukuje')
  const PODZ = wyd + 0.04
  const ten = T(9, 'ten')
  const DL = 0.46
  const W1: Przejazd = { a: ety1 - 0.04, dl: DL, kier: -1 }
  const W2: Przejazd = { a: s2 - 0.06, dl: DL, kier: 1 }
  const W3: Przejazd = { a: otw - 0.16, dl: DL, kier: -1 }
  const W4: Przejazd = { a: lad - 0.12, dl: DL, kier: 1 }
  const W5: Przejazd = { a: s5 - 0.1, dl: DL, kier: -1 }
  const W6: Przejazd = { a: s6 - 0.1, dl: DL, kier: -1 }
  const W7: Przejazd = { a: s7 - 0.1, dl: DL, kier: 1 }
  const W8: Przejazd = { a: PODZ - 0.05, dl: DL, kier: 1 }
  const W9: Przejazd = { a: s9 - 0.1, dl: DL, kier: -1 }
  const W10: Przejazd = { a: ten - 0.1, dl: DL, kier: 1 }
  const WW = [W1, W2, W3, W4, W5, W6, W7, W8, W9, W10]
  const kon = (w: Przejazd) => w.a + w.dl

  // ═════ 1. Drukarka drukuje, na etykietach przybywa białych linii; linia przecina kadr i zostawia za sobą czerń wydruku ═════
  const zos = T(1, 'zostawia')
  const V1 = 15
  const P1 = (t: number) => 10 * SKOK + bieg(t, -0.8, s2 + 0.2, V1)
  const NOWA = [0.3, 0.75, 1.2]
  const od1 = (t: number) => NOWA.map((a) => (t > a ? P1(a) + 1.75 : null))
  const drukuje = (d: Drukarka, t: number) => {
    gotowa(d)
    d.etykiety({ posuw: P1(t), wystaje: 2.5 * SKOK, druk: 'druk', ugiecie: 0.8 })
    zLiniami(d, d.wydruk, od1(t))
  }
  const k1: Kl[] = [
    { t: 0, az: -17, el: 6, d: 113, cel: [0, 21.4, 0], fov: 28 },
    { t: zos - 0.36, az: -6, el: 7, d: 109, cel: [0, 21.3, 0], fov: 28 },
    { t: ety1 - 0.1, az: 5, el: 25, d: 29, cel: [1.9, 8.7, 21.3], fov: 28 },
    { t: s2, az: 8, el: 26, d: 27, cel: [1.9, 8.7, 21.4], fov: 28 },
  ]
  const w1 = haslo({ tx: H.w, ref: lot(0.8, k1, { dryf: 0 }), gora: GORA200, szer: 0.72 })
  B.ujecie({
    od: 0,
    doo: kon(W1) + 0.05,
    poza: (d, t) => {
      const c = lot(t, k1)
      drukuje(d, t)
      w1(d, c, 1 - k(t, zos - 0.38, zos - 0.26), TUSZ)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.dz('druk', 0, 0.55, { dl: W1.a })
  for (const a of NOWA) B.dz('klik', a, 0.6)
  B.dz('szum', zos + 0.1, 0.5)
  const k1b: Kl[] = [
    { t: W1.a, az: 19, el: 6, d: 112, cel: [0, 21.4, 0], fov: 28 },
    { t: s2 + 0.5, az: 10, el: 6, d: 107, cel: [0, 21.4, 0], fov: 28 },
  ]
  const w1b = haslo({ tx: 'BIAŁE  LINIE', ref: lot(W1.a + 1, k1b, { dryf: 0 }), gora: GORA200, szer: 0.8 })
  B.ujecie({
    od: W1.a,
    doo: kon(W2) + 0.05,
    sc: zaLinia(W1),
    poza: (d, t) => {
      const c = lot(t, k1b)
      drukuje(d, t)
      const m = w1b.miejsce(d)
      // przerwa między słowami: tam staje środkowa linia
      const f = 0.0385 * m.w
      const [xg] = naEkran(c, [m.poz[0] + f * Math.cos(m.a), m.poz[1], m.poz[2] - f * Math.sin(m.a)])
      naTle(d, [
        [postoj(t, kon(W1), LE, 88, W2.a, LE)],
        [lerp(PR, xg, k(t, W1.a + 0.14, W1.a + 0.62, OUT))],
        [lerp(PR, 1832, k(t, W1.a + 0.34, W1.a + 0.74, OUT))],
      ])
      w1b(d, c, oknoSlowa(t, W1.a + 0.44, W2.a - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, W1.a + 0.44, W1.a + 0.68, OUT)) })
      return { kadr: c, ust: zalane(ATR, cien(c)) }
    },
  })
  B.dz('druk', W1.a, 0.4, { dl: s2 - W1.a })
  B.dz('uderzenie', W1.a + 0.48, 1)

  // ═════ 2–3a. Rząd punktów zapala się od lewej; pod nim jedzie czarny druk, a trzy punkty zostawiają linie; jeden z nich z bliska: brud ═════
  const rze = T(2, 'rzędem')
  const pkw = T(2, 'punktów')
  const bia = T(2, 'biała')
  const pkt = T(2, 'punkt')
  const nie = T(2, 'nie')
  const bru = T(3, 'brudny')
  const XB = X3[1]
  const k2: Kl[] = [
    { t: W2.a, az: 0, el: -20, d: 25, cel: [2.0, RY - 0.2, RZ], fov: 28 },
    { t: rze - 0.08, az: 0, el: -27, d: 7.4, cel: [-0.4, RY - 0.12, RZ], fov: 28 },
    { t: pkw + 0.2, az: 0, el: -26, d: 7.6, cel: [4.4, RY - 0.14, RZ], fov: 28 },
    { t: bia + 0.2, az: 0, el: -15, d: 19, cel: [2.0, RY - 2.5, RZ], fov: 28 },
    { t: pkt - 0.05, az: 0, el: -15, d: 18, cel: [1.9, RY - 2.4, RZ], fov: 28 },
    { t: nie + 0.12, az: 0, el: -25, d: 5.4, cel: [XB, RY - 0.42, RZ], fov: 28 },
    { t: s3, az: 0, el: -27, d: 5, cel: [XB, RY - 0.36, RZ], fov: 28 },
    { t: bru, az: 0, el: -36, d: 2.6, cel: [XB, RY - 0.03, RZ], fov: 28 },
    { t: otw + 0.4, az: 0, el: -38, d: 2.3, cel: [XB, RY - 0.02, RZ], fov: 28 },
  ]
  const DR = (t: number) => wysun(t, bia - 0.2, nie + 0.15, 32)
  const spadl = (t: number) => 40 * k(t, s3 - 0.2, s3 + 0.26, IN)
  B.ujecie({
    od: W2.a,
    doo: kon(W3) + 0.05,
    sc: zaLinia(W2),
    poza: (d, t) => {
      samaGlowica(d, KAT)
      d.brud(-9)
      for (const g of dodane(d).brud) g.visible = true
      const f = lerp(-3.4, 9.8, k(t, rze - 0.16, pkw + 0.3, (v) => v))
      const gas = 1 - k(t, s3 + 0.05, s3 + 0.6)
      punkty(d, (x) => gas * k(f, x, x + 0.5), [0, 1, 2])
      const L = DR(t)
      const y0 = spadl(t)
      if (L > 0.1 && y0 < 39) {
        d.tasmy[0].ustaw(0, L, (s) => [RZ + 0.04, RY - 0.03 - y0 - s], ET_X, L + 0.2, 'kod')
        zLiniami(d, d.tasmy[0], [-1e6, -1e6, -1e6], 'czern', ET_X, 0.05)
        ;(d.tasmy[0] as unknown as { matG: THREE.MeshStandardMaterial }).matG.roughness = 1
      }
      const c = lot(t, k2, { dryf: 0.4 })
      return { kadr: c, ust: spod(c, ATR) }
    },
  })
  B.napis('setki małych punktów', T(2, 'setek') - 0.04, bia - 0.12)
  B.podpis('biała linia', (t) => [XB, RY - 3.4 - 0 * t, RZ + 0.05], bia + 0.04, pkt - 0.02, -580, 40)
  B.podpis('nie grzeje', PKT(1), nie - 0.06, s3 - 0.02, -430, 230)
  B.podpis('brud', PKT(1), bru - 0.06, W3.a, -380, 230)
  B.dz('prad', rze, 0.45)
  B.dz('druk', bia - 0.2, 0.45, { dl: nie - bia })
  B.dz('lampka', nie, 0.8)
  B.dz('wysun', s3, 0.4)
  B.dz('dotyk', bru, 0.7)

  // ═════ 3b–4. Jedno ujęcie: pokrywa, głowica, taśma i etykiety na bok, metalowa rama ═════
  const pok = T(3, 'pokrywę')
  const pod = T(3, 'podnieś')
  const wyj = T(3, 'wyjmij')
  const tas = T(3, 'taśmę')
  const ety = T(3, 'etykiety')
  const met = T(4, 'metalowej')
  const uszk = T(4, 'uszkodzić')
  const glo4 = T(4, 'głowicę')
  const RAMA: V3 = [-4.5, 15.3, 13.6] // szara ściana wewnątrz drukarki
  const PASEK: V3 = [2.7, 16.48, 16.14]
  const k3: Kl[] = [
    { t: W3.a, az: 62, el: 12, d: 90, cel: [0, 16.6, 2], fov: 28 },
    { t: pok + 0.3, az: 54, el: 13, d: 74, cel: [1.4, 16.4, 4], fov: 28 },
    { t: pod + 0.3, az: 44, el: 13, d: 53, cel: [2.8, 16.4, 8], fov: 28 },
    { t: tas, az: 40, el: 13, d: 48, cel: [3.2, 15.8, 8.4], fov: 28 },
    { t: ety + 0.35, az: 46, el: 14, d: 46, cel: [3.8, 14.8, 8.6], fov: 28 },
    { t: met, az: 58, el: 5, d: 27, cel: [6.6, 11.8, 15], fov: 28 },
    { t: lad + 0.5, az: 53, el: 3, d: 25, cel: [6.4, 12.2, 15.2], fov: 28 },
  ]
  const poza3: Poza = (d, t) => {
    gotowa(d)
    d.otworz(k(t, otw + 0.06, pok + 0.44, IOQ))
    const o = k(t, pod - 0.02, pod + 0.46, IO)
    otwarta(d, 0.95 * o)
    const wt = k(t, wyj + 0.04, tas + 0.42, IN)
    if (wt < 1) {
      d.barwiaca({ kat: 0.475 * o })
      przesunTasme(d, 60 * wt)
    }
    // koniec etykiet cofa się spod głowicy, dopiero potem rolka zjeżdża w prawo
    const cof = k(t, tas + 0.1, ety + 0.04, IO)
    const we = k(t, ety - 0.02, ety + 0.56, IN)
    if (we < 1) {
      const w = lerp(3.6, -14, cof)
      d.etykiety({ posuw: 12 * SKOK + w, wystaje: w, bok: 70 * we, ugiecie: 0.8, druk: 'druk' })
      zLiniami(d, d.wydruk, [-1e6, -1e6, -1e6])
      d.wydruk.g.visible = w > -1.7
    } else {
      d.tasma.g.visible = d.wydruk.g.visible = false
      d.rolka.visible = false
    }
    d.brud(-9)
    for (const g of dodane(d).brud) g.visible = true
    const c = lot(t, k3)
    naTle(d, [[330], [1650], [postoj(t, kon(W3), LE, 112, W4.a, LE)]])
    return { kadr: c, ust: zalane(STAL, { ...cien(c), podloga: t < ety }) }
  }
  B.ujecie({ od: W3.a, doo: kon(W4) + 0.05, sc: zaLinia(W3), poza: poza3 })
  B.napis('taśma i etykiety na bok', wyj + 0.06, s4 - 0.02)
  B.podpis('metalowa rama', RAMA, met - 0.06, W4.a - 0.02, -400, 70)
  B.dz('pokrywa', pok + 0.1, 0.8)
  B.dz('dzwignia', pod + 0.16, 0.9)
  B.dz('wysun', tas, 0.6)
  B.dz('nasun', ety + 0.2, 0.7)
  B.dz('dotyk', met, 0.9)
  B.dz('klik', met + 0.02, 0.5)
  B.napis('ładunek szkodzi głowicy', lad + 0.12, W5.a - 0.02)
  B.N.push({
    od: met - 0.05,
    doo: W5.a + 0.05,
    el: (t, c) => {
      const fala = (a: number, p: V3, kol: string, i: number) => {
        const u = k(t, a + i * 0.15, a + 0.6 + i * 0.15, OUT)
        if (u <= 0 || u >= 1) return null
        const [x, y] = naEkran(c, p)
        return <circle key={`${a}${i}`} cx={x} cy={y} r={lerp(16, 150, u)} fill="none" stroke={kol} strokeWidth={lerp(16, 6, u)} opacity={1 - k(u, 0.5, 1)} />
      }
      // znak ładunku: pojawia się przy ramie i przeskakuje na głowicę
      const we = k(t, lad + 0.16, lad + 0.4, OUT)
      const sk = k(t, uszk - 0.04, glo4 + 0.02, IN)
      const [gx, gy] = naEkran(c, PASEK)
      const [x, y] = [lerp(1500, gx, sk), lerp(330, gy - 60, sk)]
      const zn = lerp(1, 0.55, sk) * we * (1 + 0.1 * drga(t, glo4 + 0.02, 6, 7)) * (1 - k(t, W5.a - 0.22, W5.a - 0.06, IN))
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          {[0, 1].map((i) => fala(met, RAMA, '#FFFFFF', i))}
          {[0, 1].map((i) => fala(glo4, PASEK, CZERW, i))}
          {zn > 0.01 && (
            <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${zn.toFixed(3)})`}>
              <circle r={112} fill="#FFFFFF" style={{ filter: 'drop-shadow(0 10px 22px rgba(19,32,43,.28))' }} />
              <path d="M22 -78L-44 14H-4L-22 78L44 -18H4Z" fill={TUSZ} />
            </g>
          )}
        </svg>
      )
    },
  })
  B.dz('prad', lad + 0.16, 0.55)
  B.dz('lampka', glo4, 1)
  B.dz('prasa', glo4, 0.5)

  // ═════ 5. Patyczek jedzie po pasku: dwie linie spadają z kadru w chwili, gdy mija ich punkt, trzecia zostaje ═════
  const alk = T(5, 'patyczkiem')
  const bra = T(5, 'brązowy')
  const odk = T(5, 'od')
  const CA = T(5, 'przetrzyj') - 0.06
  const CB = T(5, 'końca', 2) + 0.24
  const xWaty = (t: number) => lerp(-3.9, 9.3, k(t, CA, CB, Easing.bezier(0.45, 0.05, 0.55, 0.95)))
  const MIJA = X3.map((x) => {
    let t = CA
    while (xWaty(t) < x + 0.15) t += 1 / 240
    return t
  })
  const k5: Kl[] = [
    { t: W4.a, az: 34, el: -13, d: 41, cel: [2.4, 17, 15], fov: 28 },
    { t: glo4, az: 25, el: -19, d: 32, cel: [2.2, 16.6, 16], fov: 28 },
    { t: W5.a + 0.2, az: 20, el: -21, d: 30, cel: [2.0, 16.6, 16], fov: 28 },
    { t: CA, az: 9, el: -25, d: 23, cel: [1.4, 15.9, 16.4], fov: 28 },
    { t: CB, az: -5, el: -25, d: 23, cel: [3.2, 15.9, 16.4], fov: 28 },
    { t: s6 + 0.5, az: -13, el: -22, d: 26, cel: [2.8, 16.2, 16.2], fov: 28 },
  ]
  const poza5 = (tlo: string): Poza => (d, t) => {
    samaGlowica(d, KAT)
    d.glowica.position.x += 0.12 * drga(t, glo4 + 0.02, 9, 7)
    if (t > alk - 0.05) {
      const x = czyscGlowice(d, t, CA, CB)
      if (t < CA) {
        // patyczek z alkoholem czeka pod początkiem paska
        const u = k(t, alk - 0.05, alk + 0.45, OUT)
        const z = 1 - k(t, CA - 0.26, CA, IO)
        d.patyczek.visible = u > 0
        d.patyczek.position.set(x - 9 * (1 - u), 16.0 - 2.2 * z - 6 * (1 - u), 16.8 + 1.6 * z)
      }
    } else d.brud(-9)
    dodane(d).brud.forEach((g, i) => (g.visible = t < CA || xWaty(t) < X3[i]))
    const c = lot(t, k5)
    const L: Ln[] = [0, 1].filter((i) => t < MIJA[i] + 0.4).map((i) => zPunktu(d, c, i, { y0: lerp(0, 1090, k(t, MIJA[i], MIJA[i] + 0.4, IN)) }))
    // trzecia linia tylko drgnęła i zostaje w kadrze
    L.push(zPunktu(d, c, 2, { wx: 18 * drga(t, MIJA[2], 7, 5) + (PR - naEkran(c, PKT(2))[0]) * k(t, W6.a - 0.24, W6.a, IN) }))
    naTle(d, L)
    return { kadr: c, ust: spod(c, tlo) }
  }
  B.ujecie({ od: W4.a, doo: kon(W5) + 0.05, sc: zaLinia(W4), poza: poza5(ZOLTE) })
  B.ujecie({ od: W5.a, doo: kon(W6) + 0.05, sc: zaLinia(W5), poza: poza5(STAL) })
  B.napis('alkohol izopropylowy', T(5, 'alkoholem') - 0.04, CA - 0.02)
  B.podpis('brązowy pasek', [7.6, 16.48, 16.14], bra - 0.06, odk - 0.06, 60, 230)
  B.napis('od końca do końca', odk - 0.04, W6.a - 0.04)
  B.dz('wysun', CA, 0.5)
  B.dz('syk', CA + 0.3, 0.4)
  for (const i of [0, 1]) {
    B.dz('klik', MIJA[i], 0.8)
    B.dz('wysun', MIJA[i] + 0.12, 0.5)
  }
  B.dz('dotyk', MIJA[2], 0.8)

  // ═════ 6. Wałek; alkohol wysycha w tej samej kolejności, w której go nałożono ═════
  const obr = T(6, 'obracaj')
  const pcz = T(6, 'poczekaj')
  const WA = T(6, 'też') - 0.08
  const WB = pcz - 0.04
  const SCH: [number, number] = [pcz + 0.16, T(6, 'odparuje') + 0.42]
  const k6: Kl[] = [
    { t: W6.a, az: 48, el: 21, d: 36, cel: [2.4, 13, 16], fov: 28 },
    { t: WA + 0.4, az: 36, el: 31, d: 25, cel: [2.0, 12.2, 17], fov: 28 },
    { t: WB, az: 24, el: 33, d: 23, cel: [2.6, 12.2, 17], fov: 28 },
    { t: s7 + 0.5, az: 8, el: 27, d: 19, cel: [2.4, 12, 17], fov: 28 },
  ]
  B.ujecie({
    od: W6.a,
    doo: kon(W7) + 0.05,
    sc: zaLinia(W6),
    poza: (d, t) => {
      gotowa(d)
      d.otworz(1)
      otwarta(d, 1)
      d.tasma.g.visible = d.wydruk.g.visible = false
      d.rolka.visible = d.wieszak.visible = false
      const x = czyscWalek(d, t, WA, WB)
      const { film: f } = dodane(d)
      const [a, b] = [lerp(-3.6, 9.05, k(t, SCH[0], SCH[1], (v) => v)), Math.min(9.05, x)]
      f.visible = b - a > 0.05 && t > WA
      f.scale.x = Math.max(0.01, b - a)
      f.position.set((a + b) / 2, WALEK[1], WALEK[2])
      naTle(d, [[postoj(t, kon(W6), LE, 112, W7.a, LE)]])
      const c = lot(t, k6)
      return { kadr: c, ust: zalane(STAL, { ...cien(c), podloga: false }) }
    },
  })
  B.napis('obracaj wałek ręką', obr - 0.04, pcz - 0.1)
  B.napis('aż alkohol odparuje', T(6, 'aż') - 0.04, W7.a - 0.02)
  B.dz('pokretlo', obr, 0.6)
  B.dz('syk', SCH[0] + 0.1, 0.4)

  // ═════ 7. Test: linia dzieli kadr na przełącznik i panel; potem piętnaście etykiet ═════
  const [wyl, hold, wl] = [T(7, 'wyłącz') + 0.1, T(7, 'przytrzymaj') + 0.1, T(7, 'włącz') + 0.12]
  const n0 = B.U.length
  startPrzyciskiem(B, { a: W7.a + 0.06, b: PODZ, wyl, hold, wl, pusc: PODZ + 1, guz: [0] })
  for (const r of B.R) if (r.doo === PODZ + 1) r.doo = PODZ - 0.24 // przycisk zostaje wciśnięty do końca ujęcia
  B.U.slice(n0).forEach((u, i) => {
    const stara = u.poza
    u.poza = (d, t) => {
      const q = stara(d, t)
      if (d.wydruk.g.visible) zLiniami(d, d.wydruk, [])
      return { ...q, ust: { ...q.ust, tlo: STAL } }
    }
    if (i === 0) {
      u.od = W7.a
      u.doo = kon(W8) + 0.05
      u.sc = zaLinia(W7)
    }
  })
  const Y7 = Z230 ? 15 : 56 // w ZT230 diody są tuż pod górnym brzegiem kadru
  B.napis('wyłącz', T(7, 'wyłącz') - 0.02, T(7, 'włącz') - 0.12, { x: 480, y: Y7, rozm: 56 })
  B.napis('przytrzymaj PAUSE', T(7, 'przytrzymaj') - 0.04, PODZ - 0.38, { x: 1440, y: Y7, rozm: 56 })
  B.napis('włącz', T(7, 'włącz') - 0.02, PODZ - 0.38, { x: 480, y: Y7, rozm: 56 })

  const got = T(8, 'gotowe')
  const N8 = T(8, 'czyść') - 0.1
  const LECI: [number, number] = [W8.a + 0.2, s8 + 0.02]
  const P7 = (t: number) => 20 * SKOK + 0.2 + wysun(t, LECI[0], LECI[1], 15 * SKOK) + bieg(t, MOC + 0.3, N8 + 0.6, 13)
  const TW = Array.from({ length: 15 }, (_, i) => {
    let t = LECI[0]
    while (t < LECI[1] + 0.2 && P7(t) - P7(LECI[0]) < (i + 0.75) * SKOK) t += 1 / 240
    return t
  })
  const k7: Kl[] = [
    { t: W8.a, az: 13, el: 9, d: 84, cel: [0, 16.4, 3], fov: 28 },
    { t: s8, az: 3, el: 8, d: 77, cel: [0, 16.2, 4], fov: 28 },
    { t: MOC + 0.08, az: 0, el: 8, d: 76, cel: [0, 16.4, 4], fov: 28 },
    { t: MOC + 0.72, az: -12, el: 6, d: 108, cel: [0, 21.5, 0], fov: 28 },
    { t: N8 + 0.5, az: -19, el: 6, d: 105, cel: [0, 21.5, 0], fov: 28 },
  ]
  const w8 = haslo({ tx: 'GOTOWE', ref: lot(got, k7, { dryf: 0 }), gora: GORA200, szer: 0.74 })
  const poza7 = (kol: boolean): Poza => (d, t) => {
    const c = wBok(lot(t, k7), 0.055 * (1 - k(t, MOC, MOC + 0.6, IO)))
    gotowa(d)
    d.etykiety({ posuw: P7(t), wystaje: 2.5 * SKOK, druk: 'druk', ugiecie: 0.8 })
    zLiniami(d, d.wydruk, [])
    if (kol) w8(d, c, oknoSlowa(t, MOC + 0.46, N8 - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC + 0.46, MOC + 0.72, OUT)) })
    else if (t < s8 + 0.5) naTle(d, [[lerp(PR, 1790, k(t, kon(W8), kon(W8) + 0.34, OUT)), 7, lerp(0, 1090, k(t, s8 + 0.06, s8 + 0.46, IN))]])
    return { kadr: c, ust: zalane(kol ? ZIEL : STAL, cien(c)) }
  }
  B.ujecie({ od: W8.a, doo: MOC + 0.6, sc: zaLinia(W8), poza: poza7(false) })
  B.ujecie({ od: MOC, doo: N8 + 0.6, krag: { p: L0, dl: 0.44 }, poza: poza7(true) })
  B.N.push({
    od: W8.a + 0.1,
    doo: MOC + 0.1,
    el: (t, c) => {
      const [sx, sy] = naEkran(c, [1.9, 9, 22])
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          {TW.map((a, i) => {
            const u = k(t, a, a + 0.3, OUT)
            if (u <= 0) return null
            const wy = k(t, s8 + 0.12 + 0.02 * (i % 3), MOC + 0.02, IN)
            const [gx, gy] = [118 + (i % 3) * 154 - 620 * wy, 330 + Math.floor(i / 3) * 96]
            return <Mala key={i} x={lerp(sx, gx, u)} y={lerp(sy, gy, u)} s={lerp(1.3, 1, u)} />
          })}
        </svg>
      )
    },
  })
  B.napis('test: 15 etykiet', T(7, 'piętnaście') - 0.06, s8 + 0.02)
  B.dz('druk', LECI[0], 0.5, { dl: LECI[1] - LECI[0] })
  B.dz('licznik', LECI[0] + 0.2, 0.4)
  B.dz('klik', LECI[1], 0.7)
  B.dz('wysun', s8 + 0.36, 0.6)

  // ═════ 8. Zielone zalanie z diody STATUS, GOTOWE; głowica i nowa rolka taśmy ═════
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.5, 1)
  B.dz('druk', MOC + 0.3, 0.35, { dl: N8 - MOC })
  const nowej = T(8, 'nowej')
  const k8b: Kl[] = [
    { t: N8, az: 26, el: -5, d: 45, cel: [2.4, 17.4, 11], fov: 28 },
    { t: nowej, az: 38, el: 3, d: 47, cel: [2.8, 18.4, 9], fov: 28 },
    { t: s9 + 0.4, az: 50, el: 10, d: 51, cel: [3, 18.8, 8], fov: 28 },
  ]
  B.ujecie({
    od: N8,
    doo: kon(W9) + 0.05,
    krag: { p: [1.9, 11.4, 19.4], dl: 0.42 },
    poza: (d, t) => {
      d.obudowa(false)
      d.czesci.sciana.visible = true
      d.rolka.visible = d.wieszak.visible = false
      d.tasma.g.visible = d.wydruk.g.visible = false
      otwarta(d, 1)
      czyscGlowice(d, t, N8 + 0.3, nowej + 0.1)
      const w = lerp(42, 0, k(t, nowej - 0.1, nowej + 0.46, Easing.bezier(0.2, 0, 0.25, 1)))
      d.barwiaca({ folia: false, rolka: t > nowej - 0.1, gilza: false })
      d.rolkaK.position.x += w
      d.rolkaK.rotation.x += 0.05 * w
      const c = lot(t, k8b)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.napis('czyść głowicę', T(8, 'czyść') + 0.04, T(8, 'przy') - 0.1)
  B.napis('przy każdej nowej rolce taśmy', T(8, 'przy') - 0.02, W9.a - 0.02)
  B.dz('szum', N8 + 0.04, 0.4)
  B.dz('wysun', N8 + 0.5, 0.4)
  B.dz('nasun', nowej + 0.3, 0.8)

  // ═════ 9a. Linia wraca: trzy etykiety nachodzą na siebie, a ich linie są w tym samym miejscu ═════
  const zaw = T(9, 'zawsze')
  const tym = T(9, 'tym')
  const mie = T(9, 'miejscu')
  const Y9 = 60
  const XL9 = X3[2] - ET_X - SZER / 2 // linia względem środka etykiety
  const k9: Kl[] = [
    { t: W9.a, az: 0, el: 0, d: 60, cel: [0, Y9 + 0.9, 0], fov: 28 },
    { t: tym, az: 0, el: 0, d: 55, cel: [0, Y9 + 0.9, 0], fov: 28 },
    { t: mie + 0.2, az: 0, el: 0, d: 30, cel: [XL9 * 0.5, Y9 + 0.5, 0], fov: 28 },
    { t: ten + 0.4, az: 0, el: 0, d: 27, cel: [XL9 * 0.6, Y9 + 0.4, 0], fov: 28 },
  ]
  const WE9 = [W9.a + 0.12, W9.a + 0.28, W9.a + 0.44]
  B.ujecie({
    od: W9.a,
    doo: kon(W10) + 0.05,
    sc: zaLinia(W9),
    poza: (d, t) => {
      tylkoPustka(d)
      const u = k(t, tym - 0.1, mie + 0.12, IOQ)
      ;[-1, 0, 1].forEach((n, i) => {
        const x = n * 12.6 * (1 - u)
        const y = Y9 - 26 * (1 - k(t, WE9[i], WE9[i] + 0.46, OUT))
        d.tasmy[i].ustaw(0, SKOK, (s) => [[-0.12, 0.12, 0][i], y + SKOK / 2 - s], x - SZER / 2, SKOK, 'kod')
        zLiniami(d, d.tasmy[i], [null, null, -1e6])
      })
      const c = lot(t, k9, { dryf: 0 })
      const [px, py] = naEkran(c, [XL9, Y9, 0.12])
      const pol = naEkran(c, [XL9 + GRL, Y9, 0.12])[0] - px
      const v = k(t, mie - 0.02, mie + 0.3, IO)
      if (v > 0) naTle(d, [[px, Math.max(pol, 5), lerp(py, 0, v), lerp(py, 1080, v)]])
      return { kadr: c, ust: zalane(ATR, { podloga: false, klucz: [-14, Y9 + 24, 44], cienCel: [0, Y9, 0], cienR: 26 }) }
    },
  })
  B.napis('zawsze w tym samym miejscu', zaw - 0.04, W10.a - 0.02)
  for (const a of WE9) B.dz('wysun', a + 0.14, 0.45)
  B.dz('nasun', mie, 0.6)
  B.dz('uderzenie', mie + 0.12, 0.9)

  // ═════ 9b. Spalony punkt; linia wyjeżdża z kadru dopiero razem z głowicą ═════
  const spa = T(9, 'spalony')
  const wym = T(9, 'wymienić')
  const zgl = T(9, 'zgłoś')
  const k9b: Kl[] = [
    { t: W10.a, az: 0, el: -18, d: 20, cel: [3.6, RY - 0.4, RZ], fov: 28 },
    { t: spa + 0.05, az: 0, el: -31, d: 4.6, cel: [X3[2], RY - 0.06, RZ], fov: 28 },
    { t: wym - 0.12, az: 0, el: -32, d: 4.2, cel: [X3[2], RY - 0.05, RZ], fov: 28 },
    { t: wym + 0.36, az: 0, el: -21, d: 32, cel: [2.7, RY + 0.2, RZ], fov: 28 },
    { t: zgl + 0.4, az: 0, el: -20, d: 31, cel: [2.7, RY + 0.2, RZ], fov: 28 },
  ]
  const WYM: [number, number, number] = [wym + 0.14, wym + 0.5, zgl - 0.06]
  B.ujecie({
    od: W10.a,
    sc: zaLinia(W10),
    poza: (d, t) => {
      samaGlowica(d, KAT)
      const nowa = t > WYM[1]
      const dx = nowa ? lerp(-22, 0, k(t, WYM[1], WYM[2], OUT)) : 22 * k(t, WYM[0], WYM[1], IN)
      d.glowica.position.x += dx
      punkty(d, () => 1, nowa ? [] : [2])
      const { spal } = dodane(d)
      spal.visible = !nowa
      spal.children[1].visible = t > spa - 0.08
      spal.children[1].scale.setScalar(Math.max(0.01, lerp(2.6, 1, k(t, spa - 0.08, spa + 0.2, OUT)) * (1 + 0.1 * drga(t, spa + 0.2, 4, 5))))
      const c = lot(t, k9b, { dryf: 0.3 })
      if (!nowa) naTle(d, [zPunktu(d, c, 2, { dx })])
      return { kadr: c, ust: spod(c, ATR) }
    },
  })
  B.podpis('spalony punkt', PKT(2), spa - 0.04, wym - 0.14, -430, 240)
  B.napis('głowica do wymiany', wym - 0.02, zgl - 0.14)
  B.dz('lampka', spa, 1)
  B.dz('wysun', WYM[0] + 0.24, 0.6)
  B.dz('nasun', WYM[1] + 0.3, 0.7)
  B.dz('klik', WYM[2] - 0.06, 0.7)

  // ═════ linia, która przejeżdża przez kadr ═════
  B.N.push({
    od: W1.a,
    doo: kon(W10),
    el: (t) => {
      const w = WW.find((q) => t >= q.a && t < kon(q))
      return w ? <div style={{ position: 'absolute', left: xW(w, t) - 8, top: 0, width: 16, height: 1080, background: '#FFFFFF' }} /> : null
    },
  })
  for (const w of WW) B.dz('szum', w.a + 0.2, 0.5)

  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: [2.7, 16.5, 16.2] })
  return q
}

export const Zt220BialeLinie = utworzFilm('ZT220', film)
export const Zt230BialeLinie = utworzFilm('ZT230', film)
