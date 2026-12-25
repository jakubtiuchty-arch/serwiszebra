import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { Kursor, Obwod } from '../zd220/kableNakladki'
import { DRUK, monitorOkien, warstwa } from '../zd220/okna'
import { wlasnaTasma, type Nadruk } from './CoDruga'
import { IOQ, PR, bieg, jasno, lerp3, lot, type Kl } from './Film'
import { ET_X, SKOK, SZER, TRZ_P, TRZ_T, WALEK, plotno, tor, type Drukarka, type Tasma } from './model'
import type { StanLcd } from './lcd200'
import { GORA200, GOTOWA, KL, RDY, kadry200, poz } from './Zestaw200'
import { Budowa, SPOD, ZIEL, ZOLTE, cien, czyscGlowice, czyscWalek, haslo, otwarta, panel, przesunTasme, samaGlowica, scenaKoncowa, tylkoPustka, utworzFilm, wBok, wcis, zalane, type Koniec } from './Zestaw'
import type { Poza } from './Zasoby'
import { koniecTasmy, proba } from './Zrywa200'

// ZT220 i ZT230: wydruk się rozmazuje. Diody nie pokazują błędu (STATUS zielony), usterkę widać tylko na etykiecie.
// Motyw: smuga, która się wyostrza. Sceny i wielkie słowa wjeżdżają jako długa pozioma smuga druku i ostrzeją do czystych krawędzi.
// Próba palcem (żółty krąg nacisku) na początku ciągnie farbę po etykiecie; na końcu ten sam ruch niczego nie rozmazuje.

// ───────────────────────── smuga jako przejście ─────────────────────────

const los = (x: number) => { const v = Math.sin(x * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v) }
const szumik = (x: number) => { const i = Math.floor(x); const f = x - i; return lerp(los(i), los(i + 1), f * f * (3 - 2 * f)) }

const SM = 0.5 // tyle trwa całe przejście
const PEL = 0.24 // od tej chwili smuga zakrywa cały kadr
const RZ = 54
const HR = 1080 / RZ
/** dokąd (px) sięga rząd n smugi */
const front = (t: number, a: number, n: number, zi: number) => {
  const r = 0.55 * los(n * 1.7 + zi) + 0.45 * szumik(n * 0.21 + zi * 3)
  return -80 - 760 * r + 2840 * k(t, a, a + PEL, (v) => v ** 1.25)
}
/** część kadru, której czoło smugi jeszcze nie zakryło: przycina znaki 2D ze starej sceny */
const przedCzolem = (t: number, a: number) => {
  let p = ''
  for (let n = 0; n < RZ; n++) {
    const L = front(t, a, n, a % 7)
    if (L < 1960) p += `M${L.toFixed(1)} ${n * HR}H1960V${(n + 1) * HR + 0.6}H${L.toFixed(1)}Z`
  }
  return `path('${p || 'M0 0Z'}')`
}
const rozc = (t: number, a: number, moc: number) => moc ** (1 - k(t, a + 0.1, a + SM, OUT))
/** nowa scena wjeżdża jako pozioma smuga: najpierw poszarpany front, potem obraz ściąga się do ostrego */
const smuga = (B: Budowa, a: number, poza: Poza, o: { doo?: number; moc?: number; g?: number; lewa?: { x: number; poza: Poza } } = {}) => {
  const { doo, moc = 16, g = 0.55, lewa } = o
  const x0 = 960
  const zi = a % 7
  /** gr = prawy brzeg warstwy w kadrze (cały kadr albo lewa część podzielonego) */
  const sciezka = (gr: number) => (t: number) => {
    if (t >= a + PEL) return `M-10 -10H${gr}V1090H-10Z`
    const s = rozc(t, a, moc)
    const X = (x: number) => Math.min(gr, x0 + (x - x0) / s).toFixed(2)
    let p = ''
    for (let n = 0; n < RZ; n++) {
      const L = Math.min(2000, front(t, a, n, zi))
      if (L > 0) p += `M${X(-4)} ${(n * HR).toFixed(1)}H${X(L - 46)}L${X(L)} ${((n + 0.5) * HR).toFixed(1)}L${X(L - 46)} ${((n + 1) * HR + 0.6).toFixed(1)}H${X(-4)}Z`
    }
    return p || 'M0 0Z'
  }
  const [cala, czesc] = [sciezka(1930), sciezka(lewa?.x ?? 0)]
  const sciag = (t: number) => ({ transformOrigin: `${x0}px 540px`, transform: `scaleX(${rozc(t, a, moc).toFixed(4)})` })
  B.ujecie({ od: a, doo, poza, sc: (t) => (t >= a + SM ? null : cala(t)), styl: (t) => (t >= a + SM ? null : sciag(t)) })
  if (lewa) B.ujecie({ od: a, doo, poza: lewa.poza, sc: czesc, styl: (t) => (t >= a + SM ? {} : sciag(t)) })
  // czoło smugi niesie farbę
  B.N.push({
    od: a,
    doo: a + PEL + 0.02,
    el: (t) => {
      let p = ''
      for (let n = 0; n < RZ; n++) {
        const m = los(n * 3.3 + zi)
        if (m < 0.42) continue
        const L = front(t, a, n, zi)
        const D = 420 * m * m
        if (L + D < 0 || L > 1960) continue
        const [g0, h] = [(n + 0.12) * HR, HR * (0.35 + 0.5 * los(n * 5.1))]
        p += `M${(L - 140).toFixed(1)} ${(g0 + h / 2).toFixed(1)}L${(L - 30).toFixed(1)} ${g0.toFixed(1)}H${(L + D - 60).toFixed(1)}L${(L + D).toFixed(1)} ${(g0 + h / 2).toFixed(1)}L${(L + D - 60).toFixed(1)} ${(g0 + h).toFixed(1)}H${(L - 30).toFixed(1)}Z`
      }
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          <path d={p || 'M0 0'} fill={TUSZ} />
        </svg>
      )
    },
  })
  B.dz('szum', a + 0.12, g)
  B.dz('wysun', a + 0.1, 0.4)
}

// ───────────────────────── wielkie słowo ze smugi ─────────────────────────

const SMUGI = new WeakMap<THREE.Material, { value: THREE.Vector2 }>()
const KS = 3.6
/** e = 0 długa smuga, 1 ostre słowo; wołać po narysowaniu słowa */
const slowoZeSmugi = (d: Drukarka, tx: string, e: number, wyj = 0) => {
  d.szerHasla(tx)
  const { m } = (d as unknown as { hasla: Map<string, { m: THREE.Mesh }> }).hasla.get(tx)!
  const mt = m.material as THREE.MeshBasicMaterial
  let u = SMUGI.get(mt)
  if (!u) {
    const v = { value: new THREE.Vector2(0, 1) }
    mt.onBeforeCompile = (sh) => {
      sh.uniforms.uSmu = v
      sh.fragmentShader = sh.fragmentShader
        .replace('void main() {', `uniform vec2 uSmu;
          float losS(float x){ return fract(sin(x * 127.1) * 43758.5453); }
          float szS(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(losS(i), losS(i + 1.), f); }
          void main() {`)
        .replace('#include <map_fragment>', `
          { vec2 p = vec2((vMapUv.x - .5) * uSmu.y + .5, vMapUv.y);
            float a0 = texture2D(map, p).a * step(0., p.x) * step(p.x, 1.); // próbka poza warunkiem: inaczej na brzegu słowa zostaje kreska
            if (uSmu.x > .002) {
              float r = .3 + .45 * szS(p.y * 17.) + .25 * szS(p.y * 71.);
              float s = 0., w = 0.;
              for (int i = 0; i < 72; i++) {
                float q = (float(i) + .5) / 72.;
                float x = p.x + uSmu.x * r * q;
                float g = 1. - .8 * q;
                w += g;
                s += g * texture2D(map, vec2(x, p.y), 2.).a * step(0., x) * step(x, 1.);
              }
              float sm = clamp(s / w * (1.15 + .5 * uSmu.x) * mix(.72, 1.1, szS(p.y * 130.)), 0., 1.);
              a0 = max(sm, a0 * smoothstep(.75, .02, uSmu.x));
            }
            diffuseColor.a *= a0; }`)
    }
    mt.customProgramCacheKey = () => 'slowo-ze-smugi'
    mt.needsUpdate = true
    d.poZeruj.push(() => v.value.set(0, 1))
    SMUGI.set(mt, v)
    u = v
  }
  if ((e >= 0.9995 && wyj <= 0) || !m.visible) return void u.value.set(0, 1)
  const [w, a] = [m.scale.x, m.rotation.y]
  const x = (2.6 * wyj - 0.9 * (1 - e)) * w
  u.value.set(1.3 * Math.max((1 - e) ** 1.1, k(wyj, 0, 0.5, (v) => v)), KS)
  m.scale.x *= KS
  m.position.x += x * Math.cos(a)
  m.position.z -= x * Math.sin(a)
}
const WE = 0.5
/** wyj 0..1: słowo odjeżdża smugą w prawo */
const slowo = (d: Drukarka, w: ReturnType<typeof haslo>, tx: string, c: Kadr, t: number, a: number, kol: string, wyj = 0) => {
  if (t <= a) return
  w(d, c, 1, kol)
  slowoZeSmugi(d, tx, k(t, a, a + WE, OUT), wyj)
}

// ───────────────────────── druk rozmazany i ze smugami ─────────────────────────

const TUSZE = new WeakMap<Drukarka, HTMLCanvasElement>()
/** sam tusz zwykłej etykiety, bez papieru */
const tusz = (d: Drukarka) => {
  let q = TUSZE.get(d)
  if (q) return q
  const z = d.teks.druk.image as HTMLCanvasElement
  q = plotno(z.width, z.height)
  const c = q.getContext('2d', { willReadFrequently: true })!
  c.drawImage(z, 0, 0)
  const o = c.getImageData(0, 0, z.width, z.height)
  for (let i = 0; i < o.data.length; i += 4) {
    const l = (0.2126 * o.data[i] + 0.7152 * o.data[i + 1] + 0.0722 * o.data[i + 2]) / 255
    o.data.set([21, 23, 26, 255 * Math.max(0, Math.min(1, (0.75 - l) / 0.62))], i)
  }
  c.putImageData(o, 0, 0)
  TUSZE.set(d, q)
  return q
}
const naEtykiecie = (c: CanvasRenderingContext2D, s: number) => {
  c.beginPath()
  c.roundRect(0.2 * s, 0.15 * s, (SZER - 0.4) * s, (SKOK - 0.3) * s, 0.16 * s)
  c.clip()
}
/** druk przeciągnięty w prawo: L = jak daleko (cm), ost = ile ostrego tuszu zostaje */
const rozmazany = (d: Drukarka, L: number, zi = 0, ost = 0.72): Nadruk => (c, s) => {
  const q = tusz(d)
  const [W, H] = [SZER * s, SKOK * s]
  c.save()
  naEtykiecie(c, s)
  const h = 4
  const kx = q.width / W
  const ky = q.height / H
  for (let y = 0; y < H; y += h) {
    const l = L * s * (0.35 + 0.45 * szumik(y * 0.035 + zi) + 0.35 * szumik(y * 0.16 + zi * 5))
    const N = Math.max(6, Math.ceil(l / 5))
    for (let i = 1; i <= N; i++) {
      c.globalAlpha = 0.115 * (1 - i / (N + 1)) ** 0.8 * (0.6 + 0.6 * los(y + zi))
      c.drawImage(q, 0, y * ky, W * kx, h * ky, (i * l) / N, y, W, h)
    }
  }
  c.globalAlpha = ost
  c.drawImage(q, 0, 0, W, H)
  c.restore()
}
const czysty = (d: Drukarka): Nadruk => (c, s) => c.drawImage(tusz(d), 0, 0, SZER * s, SKOK * s)
/** czarne smugi wzdłuż posuwu etykiet: [x cm, szerokość cm, moc]; przechodzą też przez puste miejsca */
const SMU: [number, number, number][] = [[1.15, 0.34, 0.5], [3.3, 0.16, 0.34], [5.72, 0.5, 0.62], [7.35, 0.2, 0.4], [9.2, 0.38, 0.56]]
const smugi = (zi: number, moc = 1): Nadruk => (c, s) => {
  c.save()
  naEtykiecie(c, s)
  const H = SKOK * s
  c.fillStyle = '#15171A'
  for (const [x, w, m] of SMU)
    for (let i = 0; i < w * s; i += 2) {
      const u = i / (w * s)
      const brz = Math.sin(Math.PI * u) ** 0.6
      for (let y = 0; y < H; y += 12) {
        const f = y / H + zi
        const x1 = x * s + i + 7 * Math.sin(f * 2.2 + x) + 3 * szumik(f * 5 + i)
        c.globalAlpha = Math.min(1, moc * m * brz * (0.25 + 0.95 * szumik(i * 0.33 + x * 9)) * (0.45 + 0.75 * szumik(f * 4.5 + x * 3 + i * 0.05)))
        c.fillRect(x1, y, 2.4, 12.5)
      }
    }
  c.restore()
}
const razem = (...n: Nadruk[]): Nadruk => (c, s) => n.forEach((f) => f(c, s))

/** Taśma z dwoma drukami: A i B; B pojawia się pod kręgiem nacisku albo od/do miejsca na taśmie. */
type Dwa = {
  tas: Tasma
  /** pociągnięcia: [czoło x 0..1, od y, do y (0..1 od góry etykiety), numer etykiety] */
  poc: { value: THREE.Vector4[] }
  /** całość: x = ile B, y = czoło w poprzek (0..1.3), z..w = odcinek taśmy, na którym B przechodzi w A (cm) */
  cal: { value: THREE.Vector4 }
  odw: { value: number }
}
const DWA = new WeakMap<Drukarka, Map<string, Dwa>>()
const dwa = (d: Drukarka, klucz: string, A: (d: Drukarka) => Nadruk[], Bn: (d: Drukarka) => Nadruk[]): Dwa => {
  let M = DWA.get(d)
  if (!M) DWA.set(d, (M = new Map()))
  const j = M.get(klucz)
  if (j) return j
  const tas = wlasnaTasma(d, `${klucz}-a`, A)
  const tb = wlasnaTasma(d, `${klucz}-b`, Bn)
  const R = Bn(d).length
  const mapa = (tb as unknown as { teks: Record<string, THREE.Texture> }).teks.druk
  const mt = (tas as unknown as { matG: THREE.MeshStandardMaterial }).matG
  const q: Dwa = { tas, poc: { value: [0, 1].map(() => new THREE.Vector4()) }, cal: { value: new THREE.Vector4() }, odw: { value: 0 } }
  const stare = mt.onBeforeCompile
  mt.onBeforeCompile = (sh, r) => {
    stare.call(mt, sh, r)
    Object.assign(sh.uniforms, { uB: { value: mapa }, uPoc: q.poc, uCal: q.cal, uOdw: q.odw })
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', `uniform sampler2D uB; uniform vec4 uPoc[2]; uniform vec4 uCal; uniform float uOdw;
        float losD(float x){ return fract(sin(x * 127.1) * 43758.5453); }
        float szD(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(losD(i), losD(i + 1.), f); }
        void main() {`)
      .replace('#include <map_fragment>', `
        { vec4 a = texture2D(map, vMapUv), b = texture2D(uB, vMapUv);
          float ql = vMapUv.y * ${R.toFixed(1)}, lab = floor(ql), yt = 1. - fract(ql), x = vMapUv.x, f = 0.;
          for (int i = 0; i < 2; i++) {
            float n = .02 * (szD(x * 34. + float(i) * 7.) - .5);
            f = max(f, step(abs(lab - uPoc[i].w), .1) * smoothstep(uPoc[i].y - .008, uPoc[i].y + .008, yt + n) * (1. - smoothstep(uPoc[i].z - .008, uPoc[i].z + .008, yt + n))
              * (1. - smoothstep(uPoc[i].x - .012, uPoc[i].x + .002, x + .02 * szD(yt * 60.))));
          }
          float q = smoothstep(uCal.z, uCal.w, ql * ${SKOK.toFixed(3)});
          f = max(f, uCal.x * (uOdw > .5 ? q : 1. - q) * (1. - smoothstep(uCal.y - .05, uCal.y, x + .16 * szD(ql * 31.))));
          diffuseColor *= mix(a, b, f); }`)
  }
  mt.customProgramCacheKey = () => `dwa-druki-${R}`
  mt.needsUpdate = true
  d.poZeruj.push(() => {
    for (const v of q.poc.value) v.set(0, 0, 0, -99)
    q.cal.value.set(0, 9, 1e6, 1e6 + 1)
    q.odw.value = 0
  })
  M.set(klucz, q)
  return q
}
/** etykiety wychodzące z drukarki z własnym drukiem */
const pasek = (d: Drukarka, w: Tasma, posuw: number, wystaje: number, ugiecie: number, bok = 0) => {
  d.etykiety({ posuw, wystaje, bok, ugiecie, druk: 'puste' })
  d.wydruk.g.visible = false
  w.ustaw(-1.75, Math.max(-1.75, wystaje), (s) => tor(s, ugiecie), ET_X + bok, posuw, 'druk')
}
/** jedna etykieta stojąca przodem do kamery, środek w (x, Y, z) */
const stojaca = (w: Tasma, x: number, Y: number, z: number, wygiecie = 0) =>
  w.ustaw(0, SKOK, (u) => [z + wygiecie * Math.cos((u / SKOK - 0.5) * Math.PI), Y + SKOK / 2 - u], x - SZER / 2, SKOK, 'druk')

// druki użyte w filmie
const ROZ = (d: Drukarka) => [rozmazany(d, 2.6, 0), rozmazany(d, 2.1, 3), rozmazany(d, 2.9, 6)]
const ROZSMU = (d: Drukarka) => ROZ(d).map((n, i) => razem(n, smugi(i, 1.5)))
const CZY = (d: Drukarka) => [0, 1, 2].map(() => czysty(d))
const CZYSMU = (d: Drukarka) => [0, 1, 2].map((i) => razem(czysty(d), smugi(i, 1.15)))

// ───────────────────────── krąg nacisku ─────────────────────────

/** palec schematycznie: krąg nacisku ze strzałką kierunku; moc = jak mocno dociska 0..1 */
const Nacisk: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; p: V3; moc: number; kier?: 1 | -1; ru?: number; sk?: number }> = ({ t, od, doo, kadr, p, moc, kier = 1, ru = 0, sk = 1 }) => {
  const [x, y] = naEkran(kadr, p)
  const we = k(t, od, od + 0.2, OUT)
  const wy = k(t, doo - 0.14, doo)
  const r = (74 - 12 * moc) * (1.5 - 0.5 * we) * sk
  const s = r + 26 * sk
  const L = (70 + 34 * ru) * sk
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, od, od + 0.08) * (1 - wy) }}>
      <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${kier} 1)`} strokeLinecap="round" strokeLinejoin="round">
        <circle r={r} fill={ZOLTE} fillOpacity={0.82} stroke={TUSZ} strokeWidth={8 * sk} />
        <circle r={r * (0.24 + 0.36 * moc)} fill={TUSZ} />
        <path d={`M${s} 0H${s + L}M${s + L - 26 * sk} ${-26 * sk}L${s + L} 0L${s + L - 26 * sk} ${26 * sk}`} fill="none" stroke="#FFFFFF" strokeWidth={26 * sk} />
        <path d={`M${s} 0H${s + L}M${s + L - 26 * sk} ${-26 * sk}L${s + L} 0L${s + L - 26 * sk} ${26 * sk}`} fill="none" stroke={TUSZ} strokeWidth={13 * sk} />
      </g>
    </svg>
  )
}

// ───────────────────────── własne części 3D ─────────────────────────

type Czesci = { mokro: THREE.Mesh; tas: THREE.Mesh[] }
const CZESCI = new WeakMap<Drukarka, Czesci>()
/** mokra warstwa alkoholu na wałku i dwa odcinki taśmy barwiącej: woskowa (matowa) i żywiczna (błyszcząca) */
const czesci = (d: Drukarka): Czesci => {
  const j = CZESCI.get(d)
  if (j) return j
  const mokro = new THREE.Mesh(
    new THREE.CylinderGeometry(0.765, 0.765, 1, 64, 1, true).rotateZ(Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ color: '#A9C4D2', transparent: true, opacity: 0.32, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false })
  )
  const g = new THREE.PlaneGeometry(11.4, 5.9, 1, 30)
  const p = g.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.3 * Math.cos((p.getY(i) / 5.9) * Math.PI))
  g.computeVertexNormals()
  const tas = [
    new THREE.MeshPhysicalMaterial({ color: '#17181A', roughness: 0.55, side: THREE.DoubleSide }),
    new THREE.MeshPhysicalMaterial({ color: '#0B0C0E', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }),
  ].map((m) => new THREE.Mesh(g, m))
  for (const m of tas) m.castShadow = true
  d.g.add(mokro, ...tas)
  const n: Czesci = { mokro, tas }
  const zeruj = () => {
    for (const m of [mokro, ...tas]) m.visible = false
    const mt = (d.tasmy[1] as unknown as { matG: THREE.MeshStandardMaterial }).matG
    mt.roughness = 0.62
    mt.color.set('#FFFFFF')
  }
  zeruj()
  d.poZeruj.push(zeruj)
  CZESCI.set(d, n)
  return n
}

const YS = 60 // próba palcem w pustej przestrzeni

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const Z230 = H.w === 'ZT230'
  const { DP } = kadry200(H)
  const L0 = H.LED(0)
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  const lcd = (d: Drukarka, s: StanLcd = RDY) => Z230 && d.lcd(s)
  const naEt = (s: number, x: number, u = 0.8): V3 => { const [z, y] = tor(s, u); return [ET_X + x, y, z] }

  const N2 = s2 - 0.12
  const N3 = s3 - 0.1
  const N4 = s4 - 0.12
  const N5 = s5 - 0.12
  const N6 = s6 - 0.12
  const N7 = s7 - 0.12
  const N8 = s8 - 0.12
  const N9 = s9 + 0.36

  // ═════ 1. Nazwa ostrzeje ze smugi; druk na etykietach się rozmazuje, żółte ostrzeżenie; nowe etykiety mają czarne smugi ═════
  const roz = T(1, 'rozmazuje')
  const ZOL = roz + 0.06
  const cza = T(1, 'czarne')
  const k1: Kl[] = [
    { t: 0, az: 22, el: 6, d: 114, cel: [0, 21.6, 0], fov: 28 },
    { t: roz - 0.72, az: 13, el: 6, d: 108, cel: [0, 21.6, 0], fov: 28 },
    { t: roz + 0.12, az: 8, el: 25, d: 33, cel: [1.9, 9.6, 21], fov: 28 },
    { t: cza, az: 3, el: 28, d: 28, cel: [1.9, 9, 21.2], fov: 28 },
    { t: N2 + 0.5, az: -3, el: 30, d: 25, cel: [1.9, 9, 21.4], fov: 28 },
  ]
  const w1 = haslo({ tx: H.w, ref: lot(1, k1, { dryf: 0 }), gora: GORA200, szer: 0.72 })
  const WY = roz - 0.94
  const V1 = 9
  const P1 = (t: number) => 9 * SKOK + bieg(t, -0.6, N2 + 0.6, V1)
  const SMT = cza - 0.42 // smugi wychodzą spod głowicy, zanim padnie słowo
  const SMQ = P1(SMT) + 1.75
  const poza1 = (kol: boolean): Poza => (d, t) => {
    const c = lot(t, k1)
    panel(d, GOTOWA)
    lcd(d)
    const [A, C] = [dwa(d, 'roz', CZY, ROZ), dwa(d, 'rozsmu', ROZ, ROZSMU)]
    if (t < SMT) {
      A.cal.value.set(1, 1.35 * k(t, roz - 0.02, roz + 0.62, IO) + 0.0001, 1e6, 1e6 + 1)
      pasek(d, A.tas, P1(t), 2.5 * SKOK, 0.8)
    } else {
      C.cal.value.set(1, 9, SMQ, SMQ + 0.5)
      C.odw.value = 1
      pasek(d, C.tas, P1(t), 2.5 * SKOK, 0.8)
    }
    // nazwa odjeżdża smugą, zanim kamera zepchnie ją na brzeg kadru
    if (t < WY + 0.34) slowo(d, w1, H.w, lot(Math.min(t, WY), k1), t, -0.14, TUSZ, k(t, WY, WY + 0.34, IN))
    return { kadr: c, ust: kol ? zalane(ZOLTE, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: 0, poza: poza1(false) })
  B.ujecie({ od: ZOL, krag: { p: naEt(4.2, 1.4), dl: 0.46 }, poza: poza1(true) })
  B.napis('druk się rozmazuje', roz + 0.02, cza - 0.14)
  B.napis('czarne smugi', cza - 0.02, N2 - 0.04)
  B.dz('szum', 0.02, 0.6)
  B.dz('uderzenie', 0.32, 0.8)
  B.dz('druk', 0, 0.45, { dl: N2 })
  B.dz('szum', WY + 0.08, 0.5)
  B.dz('wysun', roz + 0.2, 0.9)
  B.dz('lampka', ZOL, 0.8)
  B.dz('uderzenie', ZOL + 0.1, 0.7)
  B.dz('marszcz', cza, 0.4)

  // ═════ 2. Próba palcem: krąg nacisku ciągnie kod w prawo, potem nagłówek; taśma nie pasuje do etykiet ═════
  const prs = T(2, 'przesuń')
  const sch = T(2, 'schodzi')
  const tas2 = T(2, 'taśma')
  const pas2 = T(2, 'pasuje')
  const PC: [number, number] = [T(2, 'mocno') + 0.16, sch - 0.42] // pociągnięcie po kodzie
  const PD: [number, number] = [sch - 0.16, tas2 - 0.08] // i po nagłówku
  const k2: Kl[] = [
    { t: N2, az: -15, el: 8, d: 27, cel: [0.2, YS + 0.2, 0], fov: 28 },
    { t: PC[1], az: -3, el: 10, d: 23.5, cel: [0.2, YS + 0.1, 0], fov: 28 },
    { t: tas2, az: 4, el: 10, d: 25, cel: [0.4, YS + 0.2, 0], fov: 28 },
    { t: pas2, az: 9, el: 12, d: 37, cel: [6.7, YS, 0], fov: 28 },
    { t: N3 + 0.5, az: 14, el: 13, d: 35, cel: [6.7, YS, 0], fov: 28 },
  ]
  const xC = (t: number) => lerp(0.1, 0.96, k(t, PC[0], PC[1], IOQ))
  const xD = (t: number) => lerp(0.05, 0.96, k(t, PD[0], PD[1], IOQ))
  const [YC, YD] = [0.66, 0.2] // środek pociągnięcia: ułamek wysokości etykiety od góry
  const pocE = (f: number, y: number): V3 => [(f - 0.5) * SZER, YS + SKOK / 2 - y * SKOK, 0.05]
  const pustka = (o: object = {}) => jasno({ podloga: false, klucz: [-14, 34, 40], cienCel: [2, YS, 0], cienR: 22, ...o })
  B.N.push({
    od: prs - 0.02,
    doo: tas2 - 0.02,
    el: (t, c) => {
      const drugi = t > PD[0] - 0.14
      return drugi ? (
        <Nacisk t={t} od={PD[0] - 0.14} doo={PD[1] + 0.12} kadr={c} p={pocE(xD(t), YD)} moc={k(t, PD[0] - 0.08, PD[0])} ru={k(t, PD[0], PD[0] + 0.1) * (1 - k(t, PD[1] - 0.1, PD[1]))} />
      ) : (
        <Nacisk t={t} od={prs - 0.02} doo={PC[1] + 0.14} kadr={c} p={pocE(xC(t), YC)} moc={k(t, T(2, 'mocno') - 0.04, PC[0])} ru={k(t, PC[0], PC[0] + 0.1) * (1 - k(t, PC[1] - 0.1, PC[1]))} />
      )
    },
  })
  smuga(B, N2, (d, t) => {
    const c = lot(t, k2)
    tylkoPustka(d)
    const A = dwa(d, 'palec', (x) => [czysty(x)], (x) => [rozmazany(x, 4.4, 2, 0.5)])
    A.poc.value[0].set(t > PC[0] ? xC(t) : -1, 0.44, 0.86, 0)
    A.poc.value[1].set(t > PD[0] ? xD(t) : -1, 0.05, 0.36, 0)
    stojaca(A.tas, 0, YS, 0)
    // rolka taśmy barwiącej wsuwa się z prawej
    const we = k(t, tas2 - 0.02, tas2 + 0.62, OUT)
    if (we > 0) {
      const q = proba(d)
      q.g.visible = true
      q.g.position.set(15 + 26 * (1 - we), YS, -1)
      q.g.rotation.y = -0.34
      koniecTasmy(q, 0, 0)
      q.slad.visible = false
    }
    return { kadr: c, ust: pustka({ cienCel: [6, YS, 0], cienR: 26 }) }
  }, { doo: N3 + 0.6, moc: 14 })
  B.napis('mocno palcem po wydruku', prs + 0.02, sch - 0.14)
  B.napis('druk schodzi', sch - 0.02, tas2 - 0.02)
  B.napis('taśma nie pasuje do etykiet', T(2, 'nie') - 0.04, N3 - 0.04)
  // znak „nie pasuje” między etykietą a rolką
  B.N.push({
    od: pas2 - 0.3,
    doo: N3 + 0.26,
    el: (t, c) => {
      const [x, y] = naEkran(c, [7.15, YS, 0])
      const e = k(t, pas2 - 0.3, pas2 + 0.1, OUT)
      const L = lerp(1200, 0, e)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, pas2 - 0.3, pas2 - 0.22), clipPath: t > N3 ? przedCzolem(t, N3) : undefined }}>
          <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} stroke={TUSZ} strokeWidth={24} strokeLinecap="round">
            <path d={`M${-58 - L} -30H58M${-58 - L * 0.8} 30H58`} />
            <path d="M-44 86L44 -86" strokeWidth={24} pathLength={1} />
          </g>
        </svg>
      )
    },
  })
  B.dz('dotyk', prs + 0.1, 0.8)
  B.dz('nasun', PC[0] + 0.2, 0.9)
  B.dz('syk', PC[0] + 0.3, 0.3)
  B.dz('nasun', PD[0] + 0.1, 0.8)
  B.dz('wysun', tas2 + 0.2, 0.6)
  B.dz('uderzenie', pas2 + 0.1, 0.8)

  // ═════ 3. WOSK do papieru, ŻYWICA do folii: taśma zostawia druk, krąg nacisku niczego nie rozmazuje ═════
  const wos = T(3, 'woskowa')
  const pap = T(3, 'papieru')
  const fol = T(3, 'folii')
  const zyw = T(3, 'żywiczna')
  const XF = 34 // druga próbka stoi obok
  const YE = YS - 1.9
  const [ZA, ZB] = [wos - 0.06, T(3, 'potrzebna') + 0.06] // taśma zjeżdża z etykiety
  const PA: [number, number] = [T(3, 'trzyma') + 0.1, pap + 0.4]
  const PB: [number, number] = [zyw - 0.06, zyw + 0.56]
  const k3: Kl[] = [
    { t: N3, az: 10, el: 6, d: 32, cel: [0, YS, 0], fov: 28 },
    { t: PA[1], az: -2, el: 7, d: 28.5, cel: [0, YS - 0.1, 0], fov: 28 },
    { t: T(3, 'do') - 0.02, az: -4, el: 7, d: 28.5, cel: [1.5, YS - 0.1, 0], fov: 28 },
    { t: fol + 0.32, az: 6, el: 7, d: 29.5, cel: [XF - 0.6, YS - 0.1, 0], fov: 28 },
    { t: N4 + 0.5, az: -6, el: 7, d: 28, cel: [XF, YS - 0.1, 0], fov: 28 },
  ]
  const palE = (x: number, f: number): V3 => [x + (f - 0.5) * SZER, YE + SKOK / 2 - YC * SKOK, 0.05]
  B.N.push({ od: PA[0] - 0.14, doo: PA[1] + 0.14, el: (t, c) => <Nacisk t={t} od={PA[0] - 0.14} doo={PA[1] + 0.14} kadr={c} p={palE(0, lerp(0.1, 0.92, k(t, PA[0], PA[1], IOQ)))} moc={k(t, PA[0] - 0.08, PA[0])} ru={1} sk={0.85} /> })
  B.N.push({ od: PB[0] - 0.14, doo: PB[1] + 0.14, el: (t, c) => <Nacisk t={t} od={PB[0] - 0.14} doo={PB[1] + 0.14} kadr={c} p={palE(XF, lerp(0.1, 0.92, k(t, PB[0], PB[1], IOQ)))} moc={k(t, PB[0] - 0.08, PB[0])} ru={1} sk={0.85} /> })
  smuga(B, N3, (d, t) => {
    const c = lot(t, k3)
    tylkoPustka(d)
    const { tas } = czesci(d)
    d.tasmy[0].g.visible = d.tasmy[1].g.visible = true
    stojaca(d.tasmy[0], 0, YE, 0)
    stojaca(d.tasmy[1], XF, YE, 0)
    const mt = (d.tasmy[1] as unknown as { matG: THREE.MeshStandardMaterial }).matG
    mt.roughness = 0.12
    mt.color.set('#DCE7EC')
    ;[ZA, ZB].forEach((a, i) => {
      const z = k(t, a, a + 0.62, IN)
      tas[i].visible = z < 1
      tas[i].position.set((i ? XF : 0) + 24 * z, YE, 0.35 + 1.6 * k(t, a - 0.1, a + 0.3))
      tas[i].rotation.set(0, -0.22 * k(t, a, a + 0.4), 0)
    })
    for (const [tx, x, a] of [['WOSK', 0, wos - 0.3], ['ŻYWICA', XF, T(3, 'potrzebna') - 0.1]] as const) {
      if (t < a) continue
      d.haslo(tx, [x, YE + 5.5, -2], 2.9, 0, TUSZ, 1)
      slowoZeSmugi(d, tx, k(t, a, a + WE, OUT))
    }
    const xs = c.cel[0]
    return { kadr: c, ust: pustka({ cienCel: [xs, YS, 0], cienR: 22 }) }
  }, { doo: N4 + 0.6, moc: 13 })
  const [xl, yl] = [0, YE - SKOK / 2]
  B.N.push({
    od: wos + 0.3,
    doo: N4 + 0.02,
    el: (t, c) => (
      <>
        {([['do papieru', xl, pap - 0.1, T(3, 'do') + 0.02], ['do folii', XF, fol + 0.3, N4]] as const).map(([tx, x, od, doo]) => {
          if (t < od || t > doo) return null
          const [X, Y] = naEkran(c, [x, yl - 0.5, 0])
          const u = k(t, od, od + 0.24, OUT)
          return (
            <div key={tx} style={{ position: 'absolute', left: X, top: Y + 6, transform: `translate(-50%, ${22 * (1 - u)}px)`, opacity: k(t, od, od + 0.1) * (1 - k(t, doo - 0.12, doo)), background: '#FFFFFF', color: TUSZ, fontSize: 60, lineHeight: '80px', padding: '0 24px', borderRadius: 14, fontWeight: 750, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>{tx}</div>
          )
        })}
      </>
    ),
  })
  B.dz('uderzenie', wos + 0.06, 0.7)
  B.dz('oderwij', ZA + 0.3, 0.6)
  B.dz('nasun', PA[0] + 0.2, 0.7)
  B.dz('klik', PA[1], 0.6)
  B.dz('szum', fol, 0.4)
  B.dz('uderzenie', T(3, 'potrzebna') + 0.26, 0.7)
  B.dz('oderwij', ZB + 0.3, 0.6)
  B.dz('nasun', PB[0] + 0.2, 0.7)
  B.dz('klik', PB[1], 0.6)

  // ═════ 4. Smugi w pustych miejscach; jedno ujęcie: pokrywa, głowica, taśma i etykiety na bok ═════
  const pus = T(4, 'pustych')
  const wyc = T(4, 'wyczyść')
  const otw = T(4, 'otwórz')
  const pok = T(4, 'pokrywę')
  const pod = T(4, 'podnieś')
  const wyj = T(4, 'wyjmij')
  const tas4 = T(4, 'taśmę')
  const ety = T(4, 'etykiety')
  const k4: Kl[] = [
    { t: N4, az: -8, el: 26, d: 31, cel: [1.9, 9.4, 21], fov: 28 },
    { t: pus, az: 1, el: 30, d: 23.5, cel: [1.9, 8.9, 21.4], fov: 28 },
    { t: wyc - 0.06, az: 5, el: 29, d: 24, cel: [1.9, 9, 21.4], fov: 28 },
    { t: otw - 0.1, az: 33, el: 11, d: 96, cel: [0.6, 18.6, 3], fov: 28 },
    { t: pok + 0.4, az: 38, el: 12, d: 92, cel: [1.4, 19.4, 4], fov: 28 },
    { t: pod + 0.4, az: 50, el: 13, d: 54, cel: [3, 16.6, 8], fov: 28 },
    { t: tas4 + 0.1, az: 56, el: 13, d: 48, cel: [3.6, 15.6, 8], fov: 28 },
    { t: ety + 0.5, az: 52, el: 14, d: 45, cel: [3.6, 14.8, 8.4], fov: 28 },
    { t: N5 + 0.5, az: 46, el: 11, d: 38, cel: [3.4, 14.6, 11], fov: 28 },
  ]
  const P4 = 12 * SKOK + 0.6
  smuga(B, N4, (d, t) => {
    const c = lot(t, k4)
    panel(d, GOTOWA)
    lcd(d)
    d.otworz(k(t, otw - 0.02, pok + 0.4, IOQ) + 0.012 * drga(t, pok + 0.4, 5, 7))
    const o = k(t, pod - 0.02, pod + 0.46, IO)
    otwarta(d, 0.95 * o)
    const wt = k(t, wyj + 0.04, tas4 + 0.42, IN)
    if (wt < 1) {
      d.barwiaca({ kat: 0.475 * o })
      przesunTasme(d, 60 * wt)
    }
    // koniec etykiet cofa się spod głowicy, dopiero potem rolka zjeżdża w prawo
    const cof = k(t, tas4 + 0.14, ety + 0.08, IO)
    const we = k(t, ety + 0.04, ety + 0.62, IN)
    if (we < 1) {
      const w = lerp(2.4 * SKOK, -14, cof)
      const C = dwa(d, 'smu', CZY, CZYSMU)
      C.cal.value.set(1, 9, 1e6, 1e6 + 1)
      pasek(d, C.tas, P4 + w - 2.4 * SKOK, w, 0.8, 70 * we)
      if (w <= -1.7) C.tas.g.visible = false
    } else {
      d.tasma.g.visible = d.wydruk.g.visible = false
      d.rolka.visible = false
    }
    return { kadr: c, ust: jasno(cien(c)) }
  }, { doo: N5 + 0.6, moc: 12 })
  B.napis('smugi w pustych miejscach', T(4, 'nawet') - 0.1, wyc - 0.1)
  B.napis('taśma i etykiety na bok', wyj + 0.06, N5 - 0.06)
  // puste miejsca na etykiecie, która leży przodem do kamery
  const qE = (n: number, y: number) => P4 - (n * SKOK + SKOK - y) // y = cm od góry etykiety n → odległość od głowicy
  const pusty = (n: number, x0: number, x1: number, y0: number, y1: number): V3[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => naEt(qE(n, y), x))
  const NE = Math.floor((P4 - 2.2) / SKOK) - 1
  B.N.push({ od: pus - 0.12, doo: wyc - 0.06, el: (t, c) => <Obwod t={t} od={pus - 0.12} doo={wyc - 0.06} kadr={c} P={pusty(NE, 5.6, 9.8, 1.5, 2.08)} kol={ZOLTE} ods={0} /> })
  B.N.push({ od: pus + 0.16, doo: wyc - 0.06, el: (t, c) => <Obwod t={t} od={pus + 0.16} doo={wyc - 0.06} kadr={c} P={pusty(NE, 6.7, 9.8, 4.36, 5.0)} kol={ZOLTE} ods={0} /> })
  B.dz('klik', pus, 0.6)
  B.dz('klik', pus + 0.28, 0.6)
  B.dz('szum', wyc + 0.2, 0.4)
  B.dz('pokrywa', pok + 0.1, 0.8)
  B.dz('dzwignia', pod + 0.16, 0.9)
  B.dz('wysun', tas4, 0.7)
  B.dz('nasun', ety + 0.3, 0.7)

  // ═════ 5. Brązowy pasek i wałek: patyczek z alkoholem, potem wysychają ═════
  const alk = T(5, 'patyczkiem')
  const CA = T(5, 'izopropylowym') + 0.3
  const CB = T(5, 'pasek') + 0.02
  const N5b = T(5, 'wałek') - 0.34
  const WA = T(5, 'wałek') + 0.04
  const WB = T(5, 'poczekaj') + 0.02
  const SCH: [number, number] = [WB + 0.1, N6 - 0.02]
  const k5: Kl[] = [
    { t: N5, az: 27, el: -20, d: 30, cel: [2.2, 17.6, 16], fov: 28 },
    { t: CA, ...SPOD, d: 23, cel: [1.4, 17, 16.4] },
    { t: CB, az: -6, el: -25, d: 22.4, cel: [3, 17, 16.4], fov: 28 },
    { t: N5b + 0.6, az: -10, el: -24, d: 22, cel: [3, 17, 16.4], fov: 28 },
  ]
  smuga(B, N5, (d, t) => {
    samaGlowica(d)
    const x = czyscGlowice(d, t, CA, CB)
    if (t < CA) {
      const u = k(t, alk - 0.05, alk + 0.45, OUT)
      d.patyczek.visible = u > 0
      const z = 1 - k(t, CA - 0.26, CA, IO)
      d.patyczek.position.set(x - 9 * (1 - u), 16.0 - 2.2 * z - 6 * (1 - u), 16.8 + 1.6 * z)
    }
    const c = lot(t, k5)
    return { kadr: c, ust: jasno({ podloga: false, cienR: 12, cienCel: [2.7, 16.4, 16.2], klucz: [8, 18, 46], niebo: 1.2, otoczenie: 0.55, tlo: TLO }) }
  }, { doo: N5b + 0.6, moc: 10 })
  const k5b: Kl[] = [
    { t: N5b, az: 42, el: 24, d: 32, cel: [2.4, 12.6, 16.4], fov: 28 },
    { t: WB, az: 26, el: 32, d: 24, cel: [2.4, 12.2, 17], fov: 28 },
    { t: N6 + 0.5, az: 12, el: 29, d: 21, cel: [2.4, 12, 17], fov: 28 },
  ]
  smuga(B, N5b, (d, t) => {
    d.otworz(1)
    otwarta(d, 1)
    d.tasma.g.visible = d.wydruk.g.visible = false
    d.rolka.visible = d.wieszak.visible = false
    const x = czyscWalek(d, t, WA, WB)
    const { mokro } = czesci(d)
    const [a, b] = [lerp(-3.6, 9.05, k(t, SCH[0], SCH[1], (v) => v)), Math.min(9.05, x)]
    mokro.visible = b - a > 0.05 && t > WA
    mokro.scale.x = Math.max(0.01, b - a)
    mokro.position.set((a + b) / 2, WALEK[1], WALEK[2])
    const c = lot(t, k5b)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }, { doo: N6 + 0.6, moc: 9 })
  B.napis('alkohol izopropylowy', T(5, 'alkoholem') - 0.04, T(5, 'brązowy') - 0.14)
  B.podpis('brązowy pasek', [6.4, 16.48, 16.14], T(5, 'brązowy') - 0.04, N5b - 0.02, 120, 230)
  B.napis('wałek', WA - 0.06, WB - 0.02)
  B.napis('aż wyschną', T(5, 'aż') - 0.3, N6 - 0.06)
  B.dz('nasun', alk + 0.1, 0.4)
  B.dz('wysun', CA, 0.5)
  B.dz('syk', CA + 0.3, 0.4)
  B.dz('klik', CB, 0.6)
  B.dz('pokretlo', WA + 0.1, 0.6)
  B.dz('syk', SCH[0], 0.4)

  // ═════ 6. Początek nowej rolki: słabsze napięcie, obie końcówki trzpieni wciśnięte, aż klikną ═════
  const poc6 = T(6, 'początku')
  const rol6 = T(6, 'rolki')
  const pol = T(6, 'poluzuj')
  const wci = T(6, 'wciśnij')
  const KLI = [T(6, 'końcówki') + 0.46, T(6, 'klikną') + 0.06] // tylna, przednia
  const wyK = (i: number, t: number) => 1 - 0.72 * k(t, KLI[i] - 0.6, KLI[i] - 0.14, IO) - 0.28 * k(t, KLI[i] - 0.08, KLI[i], IN) + 0.04 * drga(t, KLI[i], 9, 10)
  const luz = (t: number) => 0.5 * k(t, KLI[0], KLI[0] + 0.4, IO) + 0.5 * k(t, KLI[1], KLI[1] + 0.4, IO)
  const k6: Kl[] = [
    { t: N6, az: 26, el: 17, d: 54, cel: [2.4, 15.6, 14], fov: 28 },
    { t: poc6 + 0.1, az: 34, el: 18, d: 49, cel: [2.8, 16, 13], fov: 28 },
    { t: rol6 + 0.3, az: 44, el: 16, d: 40, cel: [4, 18.6, 9.4], fov: 28 },
    { t: wci, az: 60, el: 14, d: 30, cel: [6.4, 20.4, 7.6], fov: 28 },
    { t: KLI[1], az: 50, el: 18, d: 25, cel: [7, 20.7, 7.6], fov: 28 },
    { t: N7 + 0.5, az: 40, el: 21, d: 26, cel: [6.6, 20.6, 7.8], fov: 28 },
  ]
  smuga(B, N6, (d, t) => {
    const c = lot(t, k6)
    panel(d, GOTOWA)
    lcd(d)
    d.otworz(1)
    // nowa rolka: pełna z tyłu, na gilzie dopiero kilka zwojów
    d.barwiaca({ rz: 3.75, rn: 1.62, posuw: 6, zwis: (_x: number, s: number) => -0.16 * luz(t) * Math.sin(Math.min(1, Math.max(0, s / 14)) * Math.PI) })
    d.koncowka(0, wyK(0, t))
    d.koncowka(1, wyK(1, t))
    // druk ze smugami jest tylko na pierwszych etykietach
    const C = dwa(d, 'smu', CZY, CZYSMU)
    const p = 6 * SKOK + 0.6
    C.cal.value.set(1, 9, p - 1.15 * SKOK, p - 1.05 * SKOK)
    pasek(d, C.tas, p, 2.1 * SKOK, 0.8)
    // światło z boku: folia między rolką a głowicą zostaje czarna
    return { kadr: c, ust: jasno({ ...cien(c), klucz: lerp3(PR, [56, 40, 20], k(t, poc6, rol6 + 0.3, IO)) }) }
  }, { doo: N7 + 0.6, moc: 8 })
  B.napis('początek nowej rolki', poc6 - 0.3, pol - 0.12)
  B.napis('słabsze napięcie taśmy', pol - 0.02, wci - 0.04)
  B.napis('obie końcówki wciśnięte', T(6, 'obu') - 0.1, N7 - 0.08)
  const KON = (i: number, x = 0): V3 => [8.9 + x, (i ? TRZ_P : TRZ_T)[1], (i ? TRZ_P : TRZ_T)[0]]
  B.N.push({
    od: wci - 0.1,
    doo: N7,
    el: (t, c) => (
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        {[0, 1].map((i) => {
          const u = k(t, KLI[i] - 0.95, KLI[i] - 0.66, OUT) * (1 - k(t, KLI[i], KLI[i] + 0.16, IN))
          if (u < 0.02) return null
          const o = 0.8 + 1.35 * wyK(i, t)
          const [p, q] = [naEkran(c, KON(i, o)), naEkran(c, KON(i, o + 2.6 * u))]
          const al = Math.atan2(p[1] - q[1], p[0] - q[0])
          const g = (s: number) => `${(p[0] - 42 * Math.cos(al + s)).toFixed(1)} ${(p[1] - 42 * Math.sin(al + s)).toFixed(1)}`
          const D = `M${q[0].toFixed(1)} ${q[1].toFixed(1)}L${p[0].toFixed(1)} ${p[1].toFixed(1)}M${g(0.7)}L${p[0].toFixed(1)} ${p[1].toFixed(1)}L${g(-0.7)}`
          return (
            <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d={D} stroke="#FFFFFF" strokeWidth={28} />
              <path d={D} stroke={TUSZ} strokeWidth={15} />
            </g>
          )
        })}
      </svg>
    ),
  })
  B.dz('klik', poc6, 0.5)
  B.dz('szum', rol6, 0.3)
  for (const a of KLI) {
    B.dz('nasun', a - 0.4, 0.5)
    B.dz('klik', a, 1)
    B.dz('prasa', a, 0.4)
  }

  // ═════ 7. Wolniejszy druk i niższe zaczernienie: z każdym krokiem druk po prawej wychodzi czystszy ═════
  const zac = T(7, 'zaczernienie')
  const VK = Z230 ? [T(7, 'druk') + 0.24, T(7, 'druk') + 0.52] : [T(7, 'druk') + 0.12]
  const DK = [0, 1, 2, 3].map((i) => zac + 0.1 + i * 0.36)
  const PODZ = 1190
  const X = PODZ
  const KOL = PODZ / 2 / 1920
  const k7: Kl[] = [
    { t: N7, az: 12, el: 15, d: 54, cel: [2.9, 9.6, 20.4], fov: 28 },
    { t: VK[0], az: 8, el: 17, d: 49, cel: [2.9, 9.6, 20.4], fov: 28 },
    { t: N8 + 0.5, az: 0, el: 20, d: 43, cel: [2.4, 9.4, 20.8], fov: 28 },
  ]
  const [V7a, V7b] = [15, 8]
  const P7 = (t: number) => 20 * SKOK + bieg(t, N7 - 0.4, 99, V7b) + (V7a - V7b) * (Math.min(t, VK[0]) - N7)
  const Q7 = (t: number) => P7(t) + 1.75
  const poza7: Poza = (d, t) => {
    const c = wBok(lot(t, k7), KOL)
    panel(d, GOTOWA)
    lcd(d, lcd7(t))
    const R = dwa(d, 'roz7', CZY, (x) => [rozmazany(x, 1.9, 1, 0.6), rozmazany(x, 1.7, 4, 0.6), rozmazany(x, 2.1, 7, 0.6)])
    // od pierwszego kroku smuga słabnie, od ostatniego jej nie ma
    R.cal.value.set(1, 9, Q7(VK[0]) - 0.4, Q7(DK[2]))
    pasek(d, R.tas, P7(t), 2.5 * SKOK, 0.8)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  const KROKI: { t: number; kl: number; lcd: StanLcd }[] = Z230
    ? [
        { t: N7 + 0.34, kl: KL.lewy, lcd: { menu: 0 } },
        { t: N7 + 0.62, kl: KL.ok, lcd: poz('DARKNESS', '20.0') },
        { t: T(7, 'druk') - 0.06, kl: KL.wPrawo, lcd: poz('PRINT SPEED', '6.0') },
        ...VK.map((t, i) => ({ t, kl: KL.wDol as number, lcd: poz('PRINT SPEED', `${5 - i}.0`) })),
        { t: zac - 0.2, kl: KL.wLewo, lcd: poz('DARKNESS', '20.0') },
        ...DK.map((t, i) => ({ t, kl: KL.wDol as number, lcd: poz('DARKNESS', `${19 - i}.0`) })),
      ]
    : []
  const lcd7 = (t: number): StanLcd => KROKI.reduce<StanLcd>((s, z) => (t >= z.t + 0.08 ? z.lcd : s), RDY)
  const srL = (X - PODZ / 2 - 960) / 1920
  let pozaL: Poza
  if (Z230) {
    const kP: Kl[] = [
      { t: N7, az: -8, el: 5, d: DP * 0.94, cel: [-8.05, 20.7, 21.3], fov: 28 },
      { t: VK[0], az: -2, el: 5, d: DP * 0.84, cel: [-8.05, 20.8, 21.3], fov: 28 },
      { t: N8 + 0.4, az: 4, el: 5, d: DP * 0.82, cel: [-8.05, 20.8, 21.3], fov: 28 },
    ]
    pozaL = (d, t) => {
      panel(d, GOTOWA)
      d.lcd(lcd7(t))
      for (const kl of new Set(KROKI.map((z) => z.kl))) d.wcisnij(kl, Math.max(...KROKI.filter((z) => z.kl === kl).map((z) => wcis(t, z.t))))
      const c = wBok(lot(t, kP, { dryf: 0.4 }), srL)
      return { kadr: c, ust: jasno(cien(c)) }
    }
    for (const z of KROKI) {
      B.R.push({ i: z.kl, od: z.t - 0.08, doo: z.t + 0.1, poza: pozaL })
      B.dz('dotyk', z.t, 0.9)
      B.dz('klik', z.t + 0.02, 0.6)
    }
  } else {
    const M = monitorOkien([-46, 0, -4], 0)
    const kM: Kl[] = [M.kam(N7, 600, 60, { az: 5 }), M.kam(VK[0] - 0.1, 668, 47, { az: 2 }), M.kam(N8 + 0.4, 664, 44.5, { az: -2 })]
    pozaL = (d, t) => {
      const n = DK.filter((a) => t >= a).length
      const W = [warstwa('druk-zt220', DRUK)]
      if (n < 4) W.push(warstwa(n ? `druk-z${19 - n}` : 'druk-z19b', DRUK))
      if (t >= VK[0]) W.push(warstwa('druk-p3', DRUK))
      d.op.pokazMonitor([-46, 0, -4], 0, { warstwy: W })
      const c = wBok(lot(t, kM, { dryf: 0.4 }), srL)
      return { kadr: c, ust: jasno({ ...cien(c), cienCel: [-46, 20, 0] }) }
    }
    const [PZ, PP] = [M.srodek(DRUK, DRUK.zacz), M.srodek(DRUK, DRUK.predk)]
    const [a, b, e] = [N7 + 0.5, zac - 0.12, N8 - 0.04]
    const poL = pozaL
    B.N.push({ od: a, doo: b, poza: poL, el: (t, c) => <Obwod t={t} od={a} doo={b} kadr={c} P={M.rogi(DRUK, DRUK.predk)} kol={ZOLTE} ods={8} /> })
    B.N.push({ od: b, doo: e, poza: poL, el: (t, c) => <Obwod t={t} od={b} doo={e} kadr={c} P={M.rogi(DRUK, DRUK.zacz)} kol={ZOLTE} ods={8} /> })
    const przy = (P: V3): V3 => [P[0] + 3.7, P[1] - 0.1, P[2]]
    B.N.push({
      od: N7 + 0.45,
      doo: e,
      poza: poL,
      el: (t, c) => <Kursor t={t} od={N7 + 0.45} doo={e} kadr={c} p={lerp3(lerp3([PP[0] + 9, PP[1] - 6, PP[2]], przy(PP), k(t, N7 + 0.45, VK[0] - 0.12, IO)), przy(PZ), k(t, b - 0.2, DK[0] - 0.1, IO))} klik={[...VK, ...DK]} />,
    })
    for (const x of [...VK, ...DK]) B.dz('klik', x, 0.9)
  }
  // obie części kadru wjeżdżają tą samą smugą
  smuga(B, N7, poza7, { doo: N8 + 0.6, moc: 7, lewa: { x: X, poza: pozaL } })
  const KN = { x: PODZ + (1920 - PODZ) / 2, y: 74, rozm: 54 }
  B.napis('wolniejszy druk', VK[0] - 0.14, zac - 0.3, KN)
  B.napis('niższe zaczernienie', zac - 0.08, N8 - 0.06, KN)
  B.dz('druk', N7 + 0.1, 0.3, { dl: N8 - N7 - 0.2 })

  // ═════ 8. Zieleń z diody STATUS; krąg nacisku jedzie po czystym druku i nic nie schodzi; GOTOWE ═════
  const MOC = s8 + 0.5
  const got = T(8, 'gotowe')
  const PG: [number, number] = [T(8, 'nie') + 0.04, T(8, 'palcem') + 0.12]
  const k8: Kl[] = [
    { t: N8, az: -20, el: 7, d: 92, cel: [0, 18.4, 4], fov: 28 },
    { t: MOC + 0.3, az: -10, el: 13, d: 64, cel: [1, 14, 14], fov: 28 },
    { t: PG[0], az: -3, el: 23, d: 36, cel: [1.9, 10.2, 21], fov: 28 },
    { t: PG[1], az: 2, el: 23, d: 36, cel: [1.9, 10.2, 21], fov: 28 },
    { t: got + 0.16, az: 7, el: 6, d: 104, cel: [0, 21.8, 0], fov: 28 },
    { t: N9 + 0.5, az: 12, el: 6, d: 103, cel: [0, 21.8, 0], fov: 28 },
  ]
  const w8 = haslo({ tx: 'GOTOWE', ref: lot(got + 0.4, k8, { dryf: 0 }), gora: GORA200, szer: 0.72 })
  const P8 = 14 * SKOK + 0.9
  const poza8 = (kol: boolean): Poza => (d, t) => {
    const c = lot(t, k8)
    panel(d, GOTOWA)
    lcd(d)
    const p = P8 - 9 * (1 - k(t, N8 - 0.2, T(8, 'jest'), OUT))
    d.etykiety({ posuw: p, wystaje: 2.45 * SKOK - (P8 - p), druk: 'druk', ugiecie: 0.8 })
    if (kol) slowo(d, w8, 'GOTOWE', c, t, got + 0.02, '#FFFFFF')
    return { kadr: c, ust: kol ? zalane(ZIEL, cien(c)) : jasno(cien(c)) }
  }
  smuga(B, N8, poza8(false), { moc: 5 })
  B.ujecie({ od: MOC, doo: N9 + 0.6, krag: { p: L0, dl: 0.46 }, poza: poza8(true) })
  const NG = Math.floor((P8 - 2.4) / SKOK) - 1
  const pal8 = (f: number): V3 => naEt(P8 - (NG * SKOK + SKOK - YC * SKOK), f * SZER)
  B.N.push({ od: PG[0] - 0.16, doo: PG[1] + 0.12, el: (t, c) => <Nacisk t={t} od={PG[0] - 0.16} doo={PG[1] + 0.12} kadr={c} p={pal8(lerp(0.1, 0.94, k(t, PG[0], PG[1], IOQ)))} moc={k(t, PG[0] - 0.08, PG[0])} ru={1} sk={0.72} /> })
  B.napis('druk nie schodzi', T(8, 'nie') - 0.04, got - 0.12)
  B.dz('druk', N8 + 0.1, 0.4, { dl: 0.5 })
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.24, 1)
  B.dz('nasun', PG[0] + 0.2, 0.7)
  B.dz('klik', PG[1], 0.7)
  B.dz('szum', got, 0.5)
  B.dz('uderzenie', got + 0.36, 1)

  // ═════ 9. Smugi zostają: głowica i wałek do sprawdzenia; koniec ═════
  const glo = T(9, 'głowica')
  const wal = T(9, 'wałek')
  const zgl = T(9, 'zgłoś')
  const k9: Kl[] = [
    { t: N9, az: 34, el: 2, d: 36, cel: [2.6, 14.6, 16.4], fov: 28 },
    { t: glo + 0.16, az: 26, el: 4, d: 28, cel: [2.7, 14.4, 17], fov: 28 },
    // gumowy wałek leży za srebrną listwą: widać go dopiero z góry
    { t: wal + 0.06, az: 20, el: 26, d: 27, cel: [2.7, 14.0, 17], fov: 28 },
    { t: zgl + 0.4, az: 13, el: 28, d: 25.5, cel: [2.7, 13.9, 17], fov: 28 },
  ]
  smuga(B, N9, (d, t) => {
    const c = lot(t, k9)
    d.otworz(1)
    otwarta(d, 1)
    d.zuzycie(1)
    d.tasma.g.visible = d.wydruk.g.visible = false
    d.rolka.visible = d.wieszak.visible = false
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, niebo: 1.15 }) }
  }, { moc: 12 })
  B.podpis('głowica', [5.6, 16.5, 16.2], glo - 0.06, zgl - 0.12, 330, -230)
  B.podpis('wałek', [5.2, WALEK[1] + 0.68, WALEK[2] - 0.1], wal - 0.02, zgl - 0.12, 330, 140)
  B.dz('klik', glo, 0.6)
  B.dz('klik', wal, 0.6)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: [2.7, 14.4, 17] })
  return q
}

export const Zt220WydrukSieRozmazuje = utworzFilm('ZT220', film, ['druk-zt220', 'druk-z19b', 'druk-z18', 'druk-z17', 'druk-z16', 'druk-p3'])
export const Zt230WydrukSieRozmazuje = utworzFilm('ZT230', film)
