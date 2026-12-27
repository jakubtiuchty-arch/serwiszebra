import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, k, lerp } from '../hc100/wspolne'
import { Wstega, rysujTasme } from '../zt610/model'
import { CZERW, IOQ, SPR, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { SKOK, SZER, type DrukarkaFilm } from './film'
import { pochyl, samaTasma } from './gilza'
import { Kursor, Obwod } from './kableNakladki'
import { DRUK, monitorOkien, warstwa, type Ekran } from './okna'
import type { Poza } from './Zasoby'
import { ZIEL, ZOLTE, bl, czyscGlowice, czyscWalek, haslo, kl, led, nazwaNaStart, otworzKlape, pktTasmy, scenaKoncowa, swiatlo, utworzFilm, zalane, type Budowa, type Koniec } from './Zestaw'
import { Minuta, samBlat } from './zblizenie'
import { zarGlowicy } from './zarGlowicy'

// Wydruk się rozmazuje i zostawia czarne smugi (GK420t, GC420t). Drukarka nie zgłasza błędu, usterkę widać tylko na etykiecie.
// Motyw: smuga farby, która się wyostrza. Sceny i wielkie słowa wjeżdżają jako pozioma smuga druku i ostrzeją do czystych krawędzi.
// Próba palcem (żółty krąg nacisku) na początku ciągnie farbę po etykiecie, na końcu ten sam ruch niczego nie rozmazuje.
// Instrukcje GK420t i GC420t: „Print Quality Problems”, „Adjusting Print Quality”, „Cleaning the Printhead”, „Platen Cleaning”.

const F = 'InterHC, Inter, Arial, sans-serif'
const los = (x: number) => { const v = Math.sin(x * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v) }
const szumik = (x: number) => { const i = Math.floor(x); const f = x - i; return lerp(los(i), los(i + 1), f * f * (3 - 2 * f)) }

// ───────────────────────── smuga jako przejście ─────────────────────────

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
const smuga = (B: Budowa, a: number, poza: Poza, o: { moc?: number; g?: number } = {}) => {
  const { moc = 12, g = 0.55 } = o
  const zi = a % 7
  const sciezka = (t: number) => {
    if (t >= a + PEL) return 'M-10 -10H1930V1090H-10Z'
    const s = rozc(t, a, moc)
    const X = (x: number) => Math.min(1930, 960 + (x - 960) / s).toFixed(2)
    let p = ''
    for (let n = 0; n < RZ; n++) {
      const L = Math.min(2000, front(t, a, n, zi))
      if (L > 0) p += `M${X(-4)} ${(n * HR).toFixed(1)}H${X(L - 46)}L${X(L)} ${((n + 0.5) * HR).toFixed(1)}L${X(L - 46)} ${((n + 1) * HR + 0.6).toFixed(1)}H${X(-4)}Z`
    }
    return p || 'M0 0Z'
  }
  B.ujecie({
    od: a, poza,
    sc: (t) => (t >= a + SM ? null : sciezka(t)),
    styl: (t) => (t >= a + SM ? null : { transformOrigin: '960px 540px', transform: `scaleX(${rozc(t, a, moc).toFixed(4)})` }),
  })
  // czoło smugi niesie farbę
  B.N.push({
    od: a, doo: a + PEL + 0.02,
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
      return <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}><path d={p || 'M0 0'} fill={TUSZ} /></svg>
    },
  })
  B.dz('szum', a + 0.12, g)
  B.dz('wysun', a + 0.1, 0.4)
}

// ───────────────────────── wielkie słowo ze smugi ─────────────────────────

const SMUGI = new WeakMap<THREE.Material, { value: THREE.Vector2 }>()
const KS = 3.6
/** e = 0 długa smuga, 1 ostre słowo; wyj 0..1 = słowo odjeżdża smugą w prawo; wołać po narysowaniu słowa */
const slowoZeSmugi = (d: DrukarkaFilm, tx: string, e: number, wyj = 0) => {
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
            float a0 = texture2D(map, p).a * step(0., p.x) * step(p.x, 1.);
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
type Slowo = ReturnType<typeof haslo>
const slowo = (d: DrukarkaFilm, w: Slowo, tx: string, c: Kadr, t: number, a: number, kol: string, wyj = 0, we = WE) => {
  if (t <= a || wyj >= 1) return
  w(d, c, 1, kol)
  slowoZeSmugi(d, tx, k(t, a, a + we, OUT), wyj)
}

// ───────────────────────── druk rozmazany i ze smugami ─────────────────────────

type Nadruk = (c: CanvasRenderingContext2D, s: number) => void
const PX = 150
let TUSZ_E: HTMLCanvasElement | null = null
/** sam tusz etykiety „druk” na przezroczystym tle */
const tusz = () => {
  if (TUSZ_E) return TUSZ_E
  const q = plotno(Math.round(SZER * 200), Math.round(SKOK * 200))
  const c = q.getContext('2d', { willReadFrequently: true })!
  rysujTasme(c, 'druk', true, SZER)
  const o = c.getImageData(0, 0, q.width, q.height)
  for (let i = 0; i < o.data.length; i += 4) {
    const l = (0.2126 * o.data[i] + 0.7152 * o.data[i + 1] + 0.0722 * o.data[i + 2]) / 255
    o.data.set([21, 23, 26, 255 * Math.max(0, Math.min(1, (0.66 - l) / 0.5))], i)
  }
  c.putImageData(o, 0, 0)
  return (TUSZ_E = q)
}
const naEtykiecie = (c: CanvasRenderingContext2D, s: number) => {
  c.beginPath()
  c.roundRect(0.2 * s, 0.15 * s, (SZER - 0.4) * s, (SKOK - 0.3) * s, 0.16 * s)
  c.clip()
}
const czysty: Nadruk = (c, s) => c.drawImage(tusz(), 0, 0, SZER * s, SKOK * s)
/** druk przeciągnięty w prawo: L = jak daleko (cm), ost = ile ostrego tuszu zostaje */
const rozmazany = (L: number, zi = 0, ost = 0.72): Nadruk => (c, s) => {
  const q = tusz()
  const [W, H] = [SZER * s, SKOK * s]
  c.save()
  naEtykiecie(c, s)
  const h = 4
  const [kx, ky] = [q.width / W, q.height / H]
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
/** czarne smugi wzdłuż posuwu etykiet: [x cm, szerokość cm, moc]; przechodzą też przez puste miejsca */
const SMU: [number, number, number][] = [[1.15, 0.34, 0.5], [3.3, 0.16, 0.34], [5.72, 0.5, 0.62], [7.35, 0.2, 0.4], [9.2, 0.38, 0.56]]
const smugi = (zi: number, moc = 1): Nadruk => (c, s) => {
  c.save()
  naEtykiecie(c, s)
  const H = SKOK * s
  c.fillStyle = '#15171A'
  for (const [x, w, m] of SMU)
    for (let i = 0; i < w * s; i += 2) {
      const brz = Math.sin(Math.PI * (i / (w * s))) ** 0.6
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

/** Taśma z dwoma drukami: A i B; B pojawia się pod kręgiem nacisku, za czołem w poprzek albo od miejsca na taśmie. */
type Dwa = {
  tas: Wstega
  mat: THREE.MeshPhysicalMaterial
  /** pociągnięcia: [czoło x 0..1, od y, do y (0..1 od góry etykiety), numer etykiety] */
  poc: { value: THREE.Vector4[] }
  /** x = ile B, y = czoło w poprzek (0..1.3: B z lewej strony czoła), z..w = odcinek taśmy, na którym B przechodzi w A (cm) */
  cal: { value: THREE.Vector4 }
  /** 1 = B zaczyna się dopiero za odcinkiem z..w */
  odw: { value: number }
}
const DWA = new WeakMap<DrukarkaFilm, Map<string, Dwa>>()
const druki = (R: Nadruk[], papier?: string) => {
  const q = plotno(Math.round(SZER * PX), Math.round(SKOK * PX) * R.length)
  const c = q.getContext('2d')!
  const H = Math.round(SKOK * PX)
  const tl = plotno(Math.round(SZER * 200), Math.round(SKOK * 200))
  rysujTasme(tl.getContext('2d')!, 'puste', true, SZER)
  R.forEach((f, i) => {
    c.save()
    c.translate(0, (R.length - 1 - i) * H)
    c.drawImage(tl, 0, 0, q.width, H)
    if (papier) {
      c.save()
      naEtykiecie(c, PX)
      const g = c.createLinearGradient(0, H, q.width, 0)
      for (const [x, kol] of [[0, papier], [0.3, '#F4FAFD'], [0.42, papier], [0.62, papier], [0.74, '#EDF6FA'], [0.86, papier], [1, papier]] as const) g.addColorStop(x, kol)
      c.fillStyle = g
      c.fillRect(0, 0, q.width, H)
      c.restore()
    }
    f(c, PX)
    c.restore()
  })
  const g = tekstura(q, true)
  g.repeat.set(1, 1 / R.length)
  return g
}
let SPOD_T: THREE.Texture | null = null
const spod = () => {
  if (SPOD_T) return SPOD_T
  const q = plotno(Math.round(SZER * 200), Math.round(SKOK * 200))
  rysujTasme(q.getContext('2d')!, 'puste', false, SZER)
  return (SPOD_T = tekstura(q, true))
}
const dwa = (d: DrukarkaFilm, klucz: string, A: Nadruk[], Bn: Nadruk[], o: { papier?: string; folia?: boolean } = {}): Dwa => {
  let M = DWA.get(d)
  if (!M) DWA.set(d, (M = new Map()))
  const j = M.get(klucz)
  if (j) return j
  const [a, b, s] = [druki(A, o.papier), druki(Bn, o.papier), spod()]
  const R = A.length
  const tas = new Wstega(() => [a, s], 260, 8)
  const w = tas as unknown as { matG: THREE.Material }
  // folia błyszczy, papier jest matowy
  const mat = new THREE.MeshPhysicalMaterial({ map: a, roughness: o.folia ? 0.18 : 0.62, clearcoat: o.folia ? 1 : 0, clearcoatRoughness: 0.06, side: THREE.FrontSide })
  ;(tas.g.children[0] as THREE.Mesh).material = mat
  w.matG = mat
  const q: Dwa = { tas, mat, poc: { value: [0, 1].map(() => new THREE.Vector4()) }, cal: { value: new THREE.Vector4() }, odw: { value: 0 } }
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uB: { value: b }, uPoc: q.poc, uCal: q.cal, uOdw: q.odw })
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
  mat.customProgramCacheKey = () => `gk420-dwa-druki-${R}`
  d.g.add(tas.g)
  const zeruj = () => {
    tas.g.visible = false
    for (const v of q.poc.value) v.set(0, 0, 0, -99)
    q.cal.value.set(0, 9, 1e6, 1e6 + 1)
    q.odw.value = 0
  }
  zeruj()
  d.poZeruj.push(zeruj)
  M.set(klucz, q)
  return q
}
/** etykiety wychodzące z drukarki z własnym drukiem */
const pasek = (d: DrukarkaFilm, w: Wstega, posuw: number, wystaje: number) => {
  d.etykiety({ posuw, wystaje, druk: 'puste' })
  d.wydruk.g.visible = false
  const T = d.tor
  w.ustaw(T.druk, Math.max(T.druk, wystaje), T.p, -SZER / 2, posuw, 'puste', SZER)
}
/** jedna etykieta stojąca przodem do kamery, środek w (x, Y, z) */
const stojaca = (w: Wstega, x: number, Y: number, z: number) => w.ustaw(0, SKOK, (u) => [z, Y + SKOK / 2 - u], x - SZER / 2, SKOK, 'puste', SZER)

const ROZ = [rozmazany(2.6, 0), rozmazany(2.1, 3), rozmazany(2.9, 6)]
const ROZSMU = ROZ.map((n, i) => razem(n, smugi(i, 1.5)))
const CZY = [czysty, czysty, czysty]
const CZYSMU = CZY.map((n, i) => razem(n, smugi(i, 1.15)))

// ───────────────────────── nakładki ─────────────────────────

/** palec schematycznie: krąg nacisku ze strzałką kierunku; moc = jak mocno dociska 0..1 */
const Nacisk: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; p: V3; moc: number; ru?: number; sk?: number }> = ({ t, od, doo, kadr, p, moc, ru = 0, sk = 1 }) => {
  const [x, y] = naEkran(kadr, p)
  const we = k(t, od, od + 0.2, OUT)
  const r = (74 - 12 * moc) * (1.5 - 0.5 * we) * sk
  const s = r + 26 * sk
  const L = (70 + 34 * ru) * sk
  const str = `M${s} 0H${s + L}M${s + L - 26 * sk} ${-26 * sk}L${s + L} 0L${s + L - 26 * sk} ${26 * sk}`
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, od, od + 0.08) * (1 - k(t, doo - 0.14, doo)) }}>
      <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} strokeLinecap="round" strokeLinejoin="round">
        <circle r={r} fill={ZOLTE} fillOpacity={0.82} stroke={TUSZ} strokeWidth={8 * sk} />
        <circle r={r * (0.24 + 0.36 * moc)} fill={TUSZ} />
        <path d={str} fill="none" stroke="#FFFFFF" strokeWidth={26 * sk} />
        <path d={str} fill="none" stroke={TUSZ} strokeWidth={13 * sk} />
      </g>
    </svg>
  )
}
/** biała płytka z napisem pod punktem 3D */
const Plytka: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; p: V3; tx: string; dy?: number }> = ({ t, od, doo, kadr, p, tx, dy = 0 }) => {
  if (t < od || t > doo) return null
  const [X, Y] = naEkran(kadr, p)
  const u = k(t, od, od + 0.24, OUT)
  return <div style={{ position: 'absolute', left: X, top: Y + dy, transform: `translate(-50%, ${22 * (1 - u)}px)`, opacity: k(t, od, od + 0.1) * (1 - k(t, doo - 0.12, doo)), background: '#FFFFFF', color: TUSZ, fontSize: 60, lineHeight: '80px', padding: '0 26px', borderRadius: 14, fontWeight: 750, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>{tx}</div>
}
/** podziałka prędkości druku w cm na sekundę; v = wskazanie, ok = 0..1 zielona strefa do 8 */
const Predkosc: React.FC<{ t: number; od: number; doo: number; v: number; ok: number; x: number; y: number }> = ({ t, od, doo, v, ok, x, y }) => {
  const [w, h] = [300, 640]
  const Y = (q: number) => h - 60 - ((q - 4) / 6) * (h - 210)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, od, od + 0.14) * (1 - k(t, doo - 0.14, doo)) }}>
      <g transform={`translate(${x + 40 * (1 - k(t, od, od + 0.36, SPR))} ${y})`} fontFamily={F}>
        <rect width={w} height={h} rx={26} fill="#FFFFFF" style={{ filter: 'drop-shadow(0 12px 26px rgba(19,32,43,.2))' }} />
        <text x={w / 2} y={74} textAnchor="middle" fontSize={50} fontWeight={760} letterSpacing="-0.02em" fill={TUSZ}>cm/s</text>
        <rect x={96} y={Y(10)} width={26} height={Y(4) - Y(10)} rx={13} fill="#D5DDE1" />
        <rect x={96} y={Y(8)} width={26} height={Y(4) - Y(8)} rx={13} fill={ZIEL} opacity={ok} />
        {[4, 6, 8, 10].map((q) => (
          <g key={q}>
            <path d={`M140 ${Y(q)}H168`} stroke={TUSZ} strokeWidth={7} strokeLinecap="round" />
            <text x={186} y={Y(q) + 16} fontSize={46} fontWeight={700} fill={TUSZ}>{q}</text>
          </g>
        ))}
        <path d={`M88 ${Y(v)}L40 ${Y(v) - 30}V${Y(v) + 30}Z`} fill={TUSZ} stroke={TUSZ} strokeWidth={8} strokeLinejoin="round" />
      </g>
    </svg>
  )
}
const KRESKI = [3, 2, 1, 1, 2, 3, 1, 2, 3, 1, 1, 2, 2, 1, 3]
/** lupa nad kodem: przy dużym zaczernieniu kreski się rozlewają, przy za małym bledną; n = ustawienie 15..19 */
const Lupa: React.FC<{ t: number; od: number; doo: number; x: number; y: number; n: number; ok: number }> = ({ t, od, doo, x, y, n, ok }) => {
  const R = 250
  const we = k(t, od, od + 0.34, SPR)
  const roz = 9 * k(n, 16, 19, (v) => v ** 1.2) - 0.4
  const kr = lerp(0.3, 1, k(n, 15, 16, (v) => v))
  const suma = KRESKI.reduce((a, b) => a + b, 0)
  const j = (2 * R + 30) / suma
  let q = -R - 15
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, od, od + 0.12) * (1 - k(t, doo - 0.14, doo)) }}>
      <g transform={`translate(${x} ${y}) scale(${lerp(0.7, 1, we)})`} fontFamily={F}>
        <clipPath id="lupa-kod"><circle r={R - 8} /></clipPath>
        <circle r={R + 12} fill="#FFFFFF" style={{ filter: 'drop-shadow(0 12px 26px rgba(19,32,43,.24))' }} />
        <g clipPath="url(#lupa-kod)">
          {KRESKI.map((w, m) => {
            const a = q
            q += w * j
            return m % 2 ? null : <rect key={m} x={a - roz} y={-R} width={w * j + 2 * roz} height={2 * R} rx={Math.max(0, roz)} fill="#0C0D0F" opacity={kr} />
          })}
        </g>
        <circle r={R} fill="none" stroke={TUSZ} strokeWidth={16} />
        <circle r={R} fill="none" stroke={ZIEL} strokeWidth={20} opacity={ok} />
        <g transform={`translate(0 ${R + 6})`}>
          <rect x={-92} y={-48} width={184} height={96} rx={20} fill={TUSZ} />
          <rect x={-92} y={-48} width={184} height={96} rx={20} fill={ZIEL} opacity={ok} />
          <text textAnchor="middle" y={25} fontSize={70} fontWeight={780} letterSpacing="-0.02em" fill="#FFFFFF">{Math.round(n)}</text>
        </g>
      </g>
    </svg>
  )
}
/** biały znak zgody rysowany od lewej */
const Zgoda: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; p: V3 }> = ({ t, od, doo, kadr, p }) => {
  const [x, y] = naEkran(kadr, p)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, doo - 0.14, doo) }}>
      <g transform={`translate(${x} ${y}) scale(${lerp(0.6, 1, k(t, od, od + 0.3, SPR))})`} opacity={k(t, od, od + 0.08)}>
        <circle r={104} fill={ZIEL} stroke="#FFFFFF" strokeWidth={14} />
        <path d="M-48 4L-14 40L50 -34" fill="none" stroke="#FFFFFF" strokeWidth={28} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${k(t, od + 0.05, od + 0.32, OUT)} 1.2`} />
      </g>
    </svg>
  )
}

// ───────────────────────── własne części 3D ─────────────────────────

const TASMY = new WeakMap<DrukarkaFilm, THREE.Mesh[]>()
/** dwa odcinki taśmy barwiącej: woskowa (matowa) i żywiczna (błyszcząca) */
const odcinki = (d: DrukarkaFilm): THREE.Mesh[] => {
  const j = TASMY.get(d)
  if (j) return j
  const g = new THREE.PlaneGeometry(11.4, 6.1, 1, 30)
  const p = g.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.3 * Math.cos((p.getY(i) / 6.1) * Math.PI))
  g.computeVertexNormals()
  const L = [
    new THREE.MeshPhysicalMaterial({ color: '#17181A', roughness: 0.55, side: THREE.DoubleSide }),
    new THREE.MeshPhysicalMaterial({ color: '#0B0C0E', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }),
  ].map((m) => new THREE.Mesh(g, m))
  for (const m of L) {
    m.castShadow = true
    m.visible = false
    d.g.add(m)
  }
  d.poZeruj.push(() => L.forEach((m) => (m.visible = false)))
  TASMY.set(d, L)
  return L
}

const Z_PLYTKA = new WeakSet<DrukarkaFilm>()
/** sama taśma barwiąca w kadrze: części wózka obok głównej grupy (płytki, blokady) chowa osobno */
const samaRolka = (d: DrukarkaFilm) => {
  d.otworz(1)
  samaTasma(d)
  const plytki = d.w.wozek!.children.slice(1)
  if (!Z_PLYTKA.has(d)) {
    Z_PLYTKA.add(d)
    d.poZeruj.push(() => plytki.forEach((m) => (m.visible = true)))
  }
  plytki.forEach((m) => (m.visible = false))
}

const YS = 26 // próba palcem w pustej przestrzeni
const MON: V3 = [36, 0, -14]
const M = monitorOkien(MON, -0.08)

// ───────────────────────── film ─────────────────────────

const rozmazujeSie = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K } = H
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  const na = (s: number, x = 0) => pktTasmy(H, s, x, 0.03)
  const [N2, N3, N4, N6, N8] = [s2, s3, s4, s6, s8].map((x) => x - 0.12)

  // ═════ 1. Nazwa; druk na etykietach się rozmazuje, żółte zalanie i słowo ze smugi; nowe etykiety mają czarne smugi ═════
  const cza = T(1, 'czarne')
  const roz = Math.min(T(1, 'rozmazuje'), cza - 1.41) // wielki napis stoi czytelny co najmniej 0,8 s
  const ZAL = roz + 0.06
  const nz = nazwaNaStart(B, roz - 0.1, { N: Math.max(1.35, T(1, 'zebra') + 0.45) })
  const k1: Kl[] = [
    ...nz.kad,
    kl(nz.N + 0.62, K.wylot, { az: -26, el: 36, dm: 0.7, cel: na(2.8) }),
    kl(roz - 0.02, K.wylot, { az: -18, el: 38, dm: 0.6, cel: na(3.6) }),
    kl(ZAL + 0.36, K.przod, { el: 10, dm: 1.42, cel: [0, H.YG * 0.69, 0] }),
    kl(cza - 0.12, K.przod, { az: -8, el: 9, dm: 1.38, cel: [0, H.YG * 0.69, 0] }),
    kl(cza + 0.4, K.wylot, { az: -16, el: 38, dm: 0.7, cel: na(3.6) }),
    kl(N2 + 0.5, K.wylot, { az: -8, el: 42, dm: 0.6, cel: na(3.4) }),
  ]
  const P1 = (t: number) => bieg(t, 0.15, N2 + 0.6, 5.2)
  const SMT = cza - 0.5 // od tej chwili spod głowicy wychodzą smugi
  const h1 = haslo({ tx: 'ROZMAZANY WYDRUK', ref: lot(cza - 0.12, k1, { dryf: 0 }), szer: 0.84 })
  const p1 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k1)
    led(d, 'g')
    const p = P1(t)
    d.barwiaca({ posuw: p })
    const [A, C] = [dwa(d, 'roz', CZY, ROZ), dwa(d, 'rozsmu', ROZ, ROZSMU)]
    const wy = Math.min(11.5, 2.2 + p)
    if (t < SMT) {
      A.cal.value.set(1, 1.35 * k(t, nz.N + 0.5, roz - 0.06, IO) + 0.0001, 1e6, 1e6 + 1)
      pasek(d, A.tas, p + 2.2, wy)
    } else {
      const q0 = P1(SMT) + 2.2 - d.tor.druk
      C.cal.value.set(1, 9, q0, q0 + 0.5)
      C.odw.value = 1
      pasek(d, C.tas, p + 2.2, wy)
    }
    nz.rys(d, c, t)
    slowo(d, h1, 'ROZMAZANY WYDRUK', c, t, ZAL + 0.18, TUSZ, k(t, cza - 0.2, cza + 0.12, IN))
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: ZAL, krag: { p: na(4.4, 2.4), dl: 0.36 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(ZOLTE, c) } } })
  B.napis('czarne smugi', cza + 0.12, N2 - 0.02)
  B.dz('druk', 0.2, 0.4, { dl: ZAL })
  B.dz('wysun', roz - 0.8, 0.8)
  B.dz('uderzenie', ZAL + 0.2, 1)
  B.dz('szum', ZAL + 0.24, 0.5)
  B.dz('druk', ZAL + 0.5, 0.35, { dl: N2 - ZAL - 0.5 })
  B.dz('marszcz', cza, 0.4)

  // ═════ 2. Próba palcem: krąg nacisku ciągnie kod w prawo, potem nagłówek; rolka taśmy nie pasuje do etykiet ═════
  const prs = T(2, 'przesuń')
  const sch = T(2, 'schodzi')
  const tas2 = T(2, 'taśma')
  const pas2 = T(2, 'pasuje')
  const PC: [number, number] = [T(2, 'mocno') + 0.16, sch - 0.42]
  const PD: [number, number] = [sch - 0.16, tas2 - 0.08]
  const k2: Kl[] = [
    { t: N2, az: -15, el: 7, d: 22, cel: [0.2, YS + 0.5, 0], fov: 28 },
    { t: PC[1], az: -3, el: 9, d: 18.6, cel: [0.2, YS + 0.5, 0], fov: 28 },
    { t: tas2, az: 4, el: 9, d: 19.6, cel: [0.4, YS + 0.5, 0], fov: 28 },
    { t: pas2, az: 6, el: 11, d: 39, cel: [6.6, YS + 0.5, 0], fov: 28 },
    { t: N3 + 0.5, az: 10, el: 12, d: 37, cel: [6.6, YS + 0.5, 0], fov: 28 },
  ]
  const xC = (t: number) => lerp(0.1, 0.94, k(t, PC[0], PC[1], IOQ))
  const xD = (t: number) => lerp(0.05, 0.94, k(t, PD[0], PD[1], IOQ))
  const [YC, YD] = [0.58, 0.2] // środek pociągnięcia: ułamek wysokości etykiety od góry
  const pocE = (f: number, y: number, x = 0, Y = YS): V3 => [x + (f - 0.5) * SZER, Y + SKOK / 2 - y * SKOK, 0.05]
  const pustka = (c: Kadr, x: number, R = 22) => swiatlo(c, { podloga: false, cienCel: [x, YS, 0], cienR: R })
  B.N.push({
    od: prs - 0.02, doo: tas2 + 0.06,
    el: (t, c) => t > PD[0] - 0.14
      ? <Nacisk t={t} od={PD[0] - 0.14} doo={PD[1] + 0.12} kadr={c} p={pocE(xD(t), YD)} moc={k(t, PD[0] - 0.08, PD[0])} ru={k(t, PD[0], PD[0] + 0.1) * (1 - k(t, PD[1] - 0.1, PD[1]))} />
      : <Nacisk t={t} od={prs - 0.02} doo={PC[1] + 0.14} kadr={c} p={pocE(xC(t), YC)} moc={k(t, T(2, 'mocno') - 0.04, PC[0])} ru={k(t, PC[0], PC[0] + 0.1) * (1 - k(t, PC[1] - 0.1, PC[1]))} />,
  })
  const ROL: V3 = [14.8, YS, -1]
  smuga(B, N2, (d, t) => {
    const c = lot(t, k2)
    const we = k(t, tas2 - 0.02, tas2 + 0.62, OUT)
    if (we > 0) samaRolka(d)
    else samBlat(d)
    const A = dwa(d, 'palec', [czysty], [rozmazany(4.4, 2, 0.5)])
    A.poc.value[0].set(t > PC[0] ? xC(t) : -1, 0.38, 0.78, 0)
    A.poc.value[1].set(t > PD[0] ? xD(t) : -1, 0.05, 0.36, 0)
    stojaca(A.tas, 0, YS, 0)
    // rolka taśmy barwiącej wsuwa się z prawej
    if (we > 0) {
      const [, y0, z0] = H.TRZP.dol
      d.barwiaca({ rz: 2.6, folia: false, gilza: false })
      pochyl(d, 'dol', [ROL[0] + 26 * (1 - we), ROL[1] - y0, ROL[2] - z0], { y: -0.5, z: 0.06, obr: 1.2 - 2 * we })
    }
    return { kadr: c, ust: pustka(c, 6, 26) }
  }, { moc: 14 })
  B.napis('mocno palcem po wydruku', prs + 0.02, sch - 0.14)
  B.napis('druk schodzi', sch - 0.02, tas2 - 0.02)
  B.napis('taśma nie pasuje do etykiet', T(2, 'nie') - 0.04, N3 - 0.02)
  // znak „nie pasuje” między etykietą a rolką
  B.N.push({
    od: pas2 - 0.3, doo: N3 + 0.26,
    el: (t, c) => {
      const [x, y] = naEkran(c, [7.0, YS, 0])
      const L = lerp(1200, 0, k(t, pas2 - 0.3, pas2 + 0.1, OUT))
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, pas2 - 0.3, pas2 - 0.22), clipPath: t > N3 ? przedCzolem(t, N3) : undefined }}>
          <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} stroke={TUSZ} strokeWidth={24} strokeLinecap="round">
            <path d={`M${-58 - L} -30H58M${-58 - L * 0.8} 30H58`} />
            <path d="M-44 86L44 -86" />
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

  // ═════ 3. WOSK do papieru: krąg niczego nie rozmazuje; na folii druk rozmazany, taśma ŻYWICA przejeżdża i zostawia ostry druk ═════
  const wos = T(3, 'woskowa')
  const pap = T(3, 'papieru')
  const fol = T(3, 'folii')
  const pot = T(3, 'potrzebna')
  const zyw = T(3, 'żywiczna')
  const XF = 34 // druga próbka stoi obok
  const YE = YS - 1.9
  const ZA = wos - 0.06
  const PA: [number, number] = [T(3, 'trzyma') + 0.1, pap + 0.4]
  const ZB: [number, number] = [pot + 0.02, zyw + 0.06] // taśma żywiczna przejeżdża po folii
  const PB: [number, number] = [zyw + 0.12, N4 + 0.04]
  const k3: Kl[] = [
    { t: N3, az: 10, el: 6, d: 32, cel: [0, YS, 0], fov: 28 },
    { t: PA[1], az: -2, el: 7, d: 28.5, cel: [0, YS - 0.1, 0], fov: 28 },
    { t: T(3, 'do') - 0.02, az: -4, el: 7, d: 28.5, cel: [1.5, YS - 0.1, 0], fov: 28 },
    { t: fol + 0.32, az: 6, el: 7, d: 29.5, cel: [XF - 0.6, YS - 0.1, 0], fov: 28 },
    { t: N4 + 0.5, az: -6, el: 7, d: 28, cel: [XF, YS - 0.1, 0], fov: 28 },
  ]
  for (const [P, x] of [[PA, 0], [PB, XF]] as const)
    B.N.push({ od: P[0] - 0.14, doo: P[1] + 0.14, el: (t, c) => <Nacisk t={t} od={P[0] - 0.14} doo={P[1] + 0.14} kadr={c} p={pocE(lerp(0.1, 0.92, k(t, P[0], P[1], IOQ)), YC, x, YE)} moc={k(t, P[0] - 0.08, P[0])} ru={1} sk={0.85} /> })
  smuga(B, N3, (d, t) => {
    const c = lot(t, k3)
    samBlat(d)
    const [pa, fo] = [dwa(d, 'papier', [czysty], [czysty]), dwa(d, 'folia', [rozmazany(3.6, 5, 0.55)], [czysty], { papier: '#CBDCE5', folia: true })]
    stojaca(pa.tas, 0, YE, 0)
    stojaca(fo.tas, XF, YE, 0)
    const [w, z] = odcinki(d)
    const zj = k(t, ZA, ZA + 0.62, IN)
    w.visible = zj < 1
    w.position.set(24 * zj, YE, 0.35 + 1.6 * k(t, ZA - 0.1, ZA + 0.3))
    w.rotation.set(0, -0.22 * k(t, ZA, ZA + 0.4), 0)
    // taśma żywiczna: wjeżdża z lewej, zakrywa etykietę i jedzie dalej; za nią zostaje ostry druk
    const u = k(t, ZB[0], ZB[1], (v) => v)
    const x = lerp(-24, 24, u)
    z.visible = u > 0 && u < 1
    z.position.set(XF + x, YE, 0.42)
    z.rotation.set(0, 0, 0)
    fo.cal.value.set(1, Math.max(0.0001, (x - 5.4 + SZER / 2) / SZER), 1e6, 1e6 + 1)
    for (const [tx, sx, a] of [['WOSK', 0, wos - 0.3], ['ŻYWICA', XF, pot - 0.1]] as const) {
      if (t < a) continue
      d.haslo(tx, [sx, YE + 5.5, -2], 2.9, 0, TUSZ, 1)
      slowoZeSmugi(d, tx, k(t, a, a + WE, OUT))
    }
    return { kadr: c, ust: pustka(c, c.cel[0]) }
  }, { moc: 13 })
  B.N.push({
    od: wos + 0.3, doo: N4 + 0.02,
    el: (t, c) => (
      <>
        <Plytka t={t} od={pap - 0.1} doo={T(3, 'do') + 0.02} kadr={c} p={[0, YE - SKOK / 2 - 0.5, 0]} tx="do papieru" dy={6} />
        <Plytka t={t} od={fol + 0.3} doo={N4} kadr={c} p={[XF, YE - SKOK / 2 - 0.5, 0]} tx="do folii" dy={6} />
      </>
    ),
  })
  B.dz('uderzenie', wos + 0.06, 0.7)
  B.dz('oderwij', ZA + 0.3, 0.6)
  B.dz('nasun', PA[0] + 0.2, 0.7)
  B.dz('klik', PA[1], 0.6)
  B.dz('szum', fol, 0.4)
  B.dz('uderzenie', pot + 0.26, 0.7)
  B.dz('wysun', ZB[0] + 0.24, 0.7)
  B.dz('nasun', PB[0] + 0.2, 0.7)

  // ═════ 4 i 5. Druk zwalnia; monitor: mniejsza prędkość (4 → 3 cale na sekundę), potem zaczernienie krok po kroku w dół (lupa nad kodem) ═════
  const wol = T(4, 'wolniej')
  const ust = T(4, 'zmniejsz')
  const nwy = T(4, 'sterowniku') + 0.12 // od tej chwili kursor jest na polu prędkości
  const PRED = T(4, 'prędkość') + 0.28 // w polu prędkości 3 zamiast 4 cali na sekundę
  const zac = T(5, 'zaczernienie')
  const naj = T(5, 'najniższe')
  const wyr = T(5, 'wyraźny')
  const VZ: [number, number] = [T(4, 'drukuje') - 0.1, wol + 0.4]
  const v4 = (t: number) => lerp(10, 7.6, k(t, VZ[0], VZ[1], IO)) // wskazówka podziałki
  const vP = (t: number) => lerp(12, 5, k(t, VZ[0], VZ[1], IO)) // etykiety w kadrze
  const V4 = Array.from({ length: 1401 }, (_, i) => i).reduce<number[]>((L, i) => (L.push(i ? L[i - 1] + vP(N4 + i / 100) / 100 : 0), L), [])
  const P4 = (t: number) => { const x = Math.max(0, Math.min(1399, (t - N4) * 100)); const i = Math.floor(x); return lerp(V4[i], V4[i + 1], x - i) }
  const KROK = [0, 1, 2, 3].map((i) => zac + 0.16 + i * 0.34) // 18, 17, 16, 15
  const WROC = T(5, 'jest') + 0.02 // z powrotem 16
  const okno = (t: number): Ekran => {
    const n = KROK.filter((a) => t >= a).length
    const W = [warstwa(H.gk ? 'druk-gk420t' : 'druk-gc420t', DRUK)]
    if (t >= PRED) W.push(warstwa(n ? 'druk-p3-szare' : 'druk-p3', DRUK))
    if (n === 0) W.push(warstwa('druk-z19b', DRUK))
    else if (n === 4 && t < WROC) W.push(warstwa('druk-z15', DRUK))
    else if (t >= WROC || n === 3) W.push(warstwa('druk-z16', DRUK))
    else if (n < 3) W.push(warstwa(n === 1 ? 'druk-z18' : 'druk-z17', DRUK))
    return { warstwy: W }
  }
  const nast = (t: number) => 19 - KROK.reduce((s, a) => s + k(t, a, a + 0.16, OUT), 0) + k(t, WROC, WROC + 0.16, OUT)
  const POLE = 960
  const k4: Kl[] = [
    kl(N4, K.wylot, { az: -30, el: 28, dm: 0.86, cel: [3.6, H.WYL[1] - 1.35, H.WYL[2] + 2.4] }),
    kl(VZ[1], K.wylot, { az: -22, el: 30, dm: 0.8, cel: [3.6, H.WYL[1] - 1.55, H.WYL[2] + 2.4] }),
    kl(ust - 0.05, K.wylot, { az: -20, el: 26, dm: 1.0, cel: [5, H.WYL[1], H.WYL[2]] }),
    M.kam(nwy + 0.1, POLE, 37, { az: -5 }),
    M.kam(s5, POLE, 35, { az: -4 }),
    M.kam(s6 + 0.1, POLE, 32.5, { az: -3 }),
  ]
  smuga(B, N4, (d, t) => {
    const c = lot(t, k4)
    led(d, 'g')
    const p = P4(t)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: Math.min(11.5, 3 + p), druk: 'druk' })
    d.dod.pokazMonitor(MON, -0.08, okno(t))
    return { kadr: c, ust: swiatlo(c, { cienCel: [20, 10, 0], cienR: 50 }) }
  }, { moc: 11 })
  B.N.push({ od: N4 + 0.3, doo: ust + 0.1, el: (t) => <Predkosc t={t} od={N4 + 0.3} doo={ust + 0.1} v={v4(t)} ok={k(t, VZ[1] - 0.1, VZ[1] + 0.1)} x={1480} y={250} /> })
  const NL = { y: 44 } // nad monitorem
  B.napis('żywiczna drukuje wolniej', T(4, 'drukuje') - 0.06, ust - 0.02)
  B.napis('prędkość druku w dół', T(4, 'prędkość') - 0.08, s5 - 0.04, NL)
  B.napis('zaczernienie w dół', T(5, 'zmniejsz') + 0.12, naj - 0.1, NL)
  B.napis('najniższe z wyraźnym drukiem', naj, N6 - 0.02, NL)
  const [PZ, PP] = [M.srodek(DRUK, DRUK.zacz), M.srodek(DRUK, DRUK.predk)]
  B.N.push({ od: nwy + 0.06, doo: s5 + 0.1, el: (t, c) => <Obwod t={t} od={nwy + 0.06} doo={s5 + 0.1} kadr={c} P={M.rogi(DRUK, DRUK.predk)} kol={ZOLTE} ods={7} /> })
  B.N.push({ od: s5 + 0.3, doo: N6 + 0.1, el: (t, c) => <Obwod t={t} od={s5 + 0.3} doo={N6 + 0.1} kadr={c} P={M.rogi(DRUK, DRUK.zacz)} kol={t > wyr - 0.05 ? ZIEL : ZOLTE} ods={7} /> })
  B.N.push({
    od: nwy, doo: N6 + 0.1,
    el: (t, c) => {
      const a = lerp3([PP[0] + 7, PP[1] - 6, PP[2]], [PP[0] + 3.9, PP[1] - 0.1, PP[2]], k(t, nwy + 0.05, PRED - 0.1, IO))
      return <Kursor t={t} od={nwy} doo={N6 + 0.1} kadr={c} p={lerp3(a, [PZ[0] + 3.9, PZ[1] - 0.1, PZ[2]], k(t, s5 + 0.2, KROK[0] - 0.12, IO))} klik={[PRED, ...KROK, WROC]} />
    },
  })
  B.N.push({ od: T(5, 'zmniejsz') + 0.1, doo: N6 + 0.1, el: (t) => <Lupa t={t} od={T(5, 'zmniejsz') + 0.1} doo={N6 + 0.1} x={1610} y={640} n={nast(t)} ok={k(t, wyr - 0.05, wyr + 0.1)} /> })
  B.dz('druk', N4 + 0.3, 0.4, { dl: ust - N4 - 0.3 })
  B.dz('szum', ust, 0.4)
  B.dz('klik', PRED, 0.7)
  for (const a of KROK) B.dz('klik', a, 0.7)
  B.dz('klik', WROC, 0.7)
  B.dz('lampka', wyr, 0.7)

  // ═════ 6 i 7. Smugi w pustych miejscach; klapa w górę, gorąca głowica; patyczek czyści głowicę ═════
  const pus = T(6, 'pustych')
  const wyc = T(6, 'wyczyść')
  const otw = T(6, 'otwórz')
  const uwa = T(6, 'uważaj')
  const gor = T(6, 'gorąca')
  const A7 = T(7, 'przetrzyj') - 0.02
  const M7 = T(7, 'na') + 0.02
  const wy7 = T(7, 'wyczyść')
  const wal = T(7, 'wałek')
  const odc = T(7, 'odczekaj')
  const B7 = wy7 - 0.02
  const N7b = wy7 + 0.16
  const P6 = 11.6
  const k6: Kl[] = [
    kl(N6, K.wylot, { az: -18, el: 40, dm: 0.72, cel: na(4.4) }),
    kl(pus, K.wylot, { az: -8, el: 46, dm: 0.54, cel: na(4.6, 0.8) }),
    kl(wyc - 0.06, K.wylot, { az: -6, el: 45, dm: 0.52, cel: na(4.7, 0.9) }),
    kl(otw - 0.06, K.calosc, { az: -26, el: 20, dm: 0.96 }),
    kl(otw + 0.8, K.otwarta, { az: -30, el: 23, dm: 0.88 }),
    kl(uwa + 0.6, K.glowica, { az: -22, el: 11, dm: 1.2 }),
    kl(gor, K.glowica, { az: -18, el: 8, dm: 0.94 }),
    kl(A7, K.glowica, { az: -14, el: 8, dm: 0.96 }),
    kl(M7, K.glowica, { az: -8, el: 6, dm: 0.88 }),
    kl(N7b + 0.5, K.glowica, { az: -14, el: 7, dm: 0.9 }),
  ]
  smuga(B, N6, (d, t) => {
    const c = lot(t, k6)
    led(d, t < otw + 0.1 ? 'g' : 'r', t < otw + 0.1 ? 1 : bl(t))
    otworzKlape(d, t, otw + 0.02, otw + 0.82)
    // przed czyszczeniem taśma barwiąca wychodzi z drukarki i odsłania głowicę
    const g = k(t, otw + 0.84, uwa + 0.62, IN)
    d.barwiaca(g < 1 ? {} : null)
    d.kalka.position.set(-7 * g, 16 * g, 36 * g)
    const C = dwa(d, 'smu', CZY, CZYSMU)
    C.cal.value.set(1, 9, 1e6, 1e6 + 1)
    pasek(d, C.tas, P6, 11.5)
    czyscGlowice(d, H, t, A7, M7, B7)
    const z = k(t, otw + 0.5, uwa + 0.3) * (1 - k(t, gor + 0.5, A7 - 0.3, IO))
    const mig = z * (0.88 + 0.12 * Math.sin(t * 9))
    d.zar(0.3 * mig)
    zarGlowicy(d, mig, { aura: 0.8 })
    return { kadr: c, ust: swiatlo(c) }
  }, { moc: 11 })
  // puste miejsca na pierwszej etykiecie, która wyszła w całości
  const pusty = (n: number, x0: number, x1: number, y0: number, y1: number): V3[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => na(P6 - SKOK * (n + 1) + y, x - SZER / 2))
  B.N.push({ od: pus - 0.16, doo: wyc - 0.06, el: (t, c) => <Obwod t={t} od={pus - 0.16} doo={wyc - 0.06} kadr={c} P={pusty(0, 5.0, 9.7, 0.4, 1.7)} kol={ZOLTE} ods={0} /> })
  B.N.push({ od: pus + 0.14, doo: wyc - 0.06, el: (t, c) => <Obwod t={t} od={pus + 0.14} doo={wyc - 0.06} kadr={c} P={pusty(1, 6.8, 9.7, 4.12, 5.08)} kol={ZOLTE} ods={0} /> })
  B.napis('smugi w pustych miejscach', T(6, 'nawet') - 0.1, wyc - 0.06)
  B.napis('wyczyść głowicę', wyc, otw - 0.1)
  B.napis('otwórz pokrywę', otw - 0.05, T(6, 'ale') + 0.04)
  B.podpis('gorąca głowica', [3.2, H.GLOW[1], H.GLOW[2]], gor - 0.2, gor + 0.86, 330, 250, { tlo: CZERW, kol: '#FFFFFF' })
  B.napis('patyczek z alkoholem', T(7, 'patyczkiem') + 0.06, T(7, 'od') - 0.1)
  B.napis('od środka na zewnątrz', T(7, 'od') - 0.04, N7b - 0.02)
  B.dz('klik', pus - 0.1, 0.6)
  B.dz('klik', pus + 0.2, 0.6)
  B.dz('szum', wyc + 0.2, 0.4)
  B.dz('klik', otw, 0.6)
  B.dz('pokrywa', otw + 0.15, 0.8)
  B.dz('wysun', otw + 0.95, 0.5)
  B.dz('prad', uwa + 0.1, 0.5)
  B.dz('dotyk', A7, 0.5)
  B.dz('nasun', A7 + 0.3, 0.4)
  B.dz('nasun', M7 + 0.3, 0.4)

  // ═════ 7b. Wałek: patyczek, potem minuta przerwy ═════
  const WA = wal - 0.06
  const WB = odc + 0.44
  const k7b: Kl[] = [
    kl(N7b, K.walek, { az: -34, el: 30, dm: 1.3, cel: [0, H.WALEK[1] + 0.6, H.WALEK[2]] }),
    kl(WB, K.walek, { az: -18, el: 36, dm: 0.98, cel: [1.4, H.WALEK[1], H.WALEK[2]] }),
    kl(N8 + 0.5, K.walek, { az: -10, el: 38, dm: 0.94, cel: [2.2, H.WALEK[1], H.WALEK[2]] }),
  ]
  smuga(B, N7b, (d, t) => {
    const c = lot(t, k7b)
    d.otworz(1)
    led(d, 'r', bl(t))
    d.barwiaca(null)
    d.etykiety(null)
    czyscWalek(d, H, t, WA, WB)
    return { kadr: c, ust: swiatlo(c) }
  }, { moc: 9 })
  B.napis('wyczyść też wałek', N7b + 0.24, odc - 0.04)
  B.napis('odczekaj minutę', odc + 0.02, N8 - 0.02)
  B.N.push({ od: odc + 0.12, doo: N8 + 0.16, el: (t) => <Minuta t={t} od={odc + 0.12} a={odc + 0.3} b={N8 - 0.04} doo={N8 + 0.16} x={1480} y={720} r={150} /> })
  B.dz('pokretlo', WA + 0.1, 0.6)
  B.dz('licznik', odc + 0.3, 0.4)

  // ═════ 8. Czysta etykieta, zielone zalanie i GOTOWE; ten sam ruch palcem niczego nie rozmazuje ═════
  const pal = T(8, 'palcem')
  const got = T(8, 'gotowe')
  const MOC = s8 + 0.56
  const N9 = s9 + 0.22
  const PE: [number, number] = [pal + 0.18, got + 0.06]
  const k8: Kl[] = [
    kl(N8, K.wylot, { az: -22, el: 34, dm: 0.86, cel: na(3) }),
    kl(MOC - 0.1, K.wylot, { az: -16, el: 36, dm: 0.74, cel: na(3.4) }),
    kl(MOC + 0.36, K.przod, { el: 9, dm: 1.42, cel: [0, H.YG * 0.69, 0] }),
    kl(pal - 0.34, K.przod, { az: -7, el: 9, dm: 1.38, cel: [0, H.YG * 0.69, 0] }),
    kl(pal + 0.16, K.wylot, { az: -10, el: 40, dm: 0.7, cel: na(4.4) }),
    kl(N9 + 0.5, K.wylot, { az: -4, el: 43, dm: 0.64, cel: na(4.4) }),
  ]
  const P8 = (t: number) => bieg(t, N8 - 0.2, pal + 0.1, 7.4)
  const KON8 = P8(pal + 0.3)
  // etykieta, która na końcu leży cała przed drukarką; zaokrąglenie, żeby stanęła zawsze w tym samym miejscu
  const D8 = Math.ceil(KON8 / SKOK) * SKOK - KON8 + 11.1 - 2 * SKOK
  const h8 = haslo({ tx: 'GOTOWE', ref: lot(pal - 0.34, k8, { dryf: 0 }), szer: 0.74 })
  const p8 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k8)
    led(d, 'g')
    const p = P8(t)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p + D8, wystaje: Math.min(11.5, 1 + p), druk: 'druk' })
    slowo(d, h8, 'GOTOWE', c, t, MOC + 0.16, '#FFFFFF', k(t, pal - 0.38, pal - 0.06, IN), 0.34)
    return c
  }
  smuga(B, N8, (d, t) => { const c = p8(d, t); return { kadr: c, ust: swiatlo(c) } }, { moc: 10 })
  B.ujecie({ od: MOC, krag: { p: na(4.4), dl: 0.36 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  // etykieta w całości przed drukarką: jej górny brzeg w cm od wylotu
  const G8 = ((((KON8 + D8) % SKOK) + SKOK) % SKOK) + SKOK > 11.5 ? ((KON8 + D8) % SKOK) : ((KON8 + D8) % SKOK) + (((KON8 + D8) % SKOK) + 2 * SKOK <= 11.5 ? SKOK : 0)
  const pE8 = (t: number): V3 => na(G8 + YC * SKOK, lerp(-4.0, 4.1, k(t, PE[0], PE[1], IOQ)))
  B.N.push({ od: PE[0] - 0.2, doo: PE[1] + 0.16, el: (t, c) => <Nacisk t={t} od={PE[0] - 0.2} doo={PE[1] + 0.16} kadr={c} p={pE8(t)} moc={k(t, PE[0] - 0.1, PE[0])} ru={1} sk={0.95} /> })
  B.N.push({ od: got + 0.1, doo: N9 + 0.1, el: (t, c) => <Zgoda t={t} od={got + 0.1} doo={N9 + 0.1} kadr={c} p={na(G8 + YC * SKOK, 0)} /> })
  B.napis('druk nie schodzi pod palcem', pal, N9 - 0.02)
  B.dz('druk', N8 + 0.1, 0.4, { dl: pal - N8 })
  B.dz('uderzenie', MOC + 0.16, 1)
  B.dz('szum', pal - 0.3, 0.4)
  B.dz('nasun', PE[0] + 0.2, 0.8)
  B.dz('lampka', got + 0.1, 0.8)

  // ═════ 9. Smugi zostają: żółte zalanie, drukarka bez klapy; głowica i wałek mogą być zużyte ═════
  const glo = T(9, 'głowica')
  const wa9 = T(9, 'wałek')
  const zgl = T(9, 'zgłoś')
  const N9b = glo - 0.3
  const k9: Kl[] = [
    kl(N9, K.wylot, { az: -12, el: 40, dm: 0.72, cel: na(4) }),
    kl(N9b + 0.4, K.wylot, { az: -8, el: 42, dm: 0.6, cel: na(4.2) }),
  ]
  smuga(B, N9, (d, t) => {
    const c = lot(t, k9)
    led(d, 'g')
    const p = 20 + bieg(t, N9 - 0.2, N9b + 0.4, 6)
    d.barwiaca({ posuw: p })
    const C = dwa(d, 'smu', CZY, CZYSMU)
    C.cal.value.set(1, 9, 1e6, 1e6 + 1)
    pasek(d, C.tas, p, 11.5)
    return { kadr: c, ust: zalane(ZOLTE, c) }
  }, { moc: 11 })
  // otwarta drukarka po czyszczeniu: głowica u góry, wałek pod nią
  const [G, W] = [H.GLOW, H.WALEK]
  const SR9: V3 = [0, (G[1] + W[1]) / 2 + 1.8, (G[2] + W[2]) / 2]
  const k9b: Kl[] = [
    kl(N9b, K.otwarta, { az: -26, el: 20, dm: 0.74, cel: SR9 }),
    kl(zgl + 0.4, K.otwarta, { az: -14, el: 17, dm: 0.74, cel: [SR9[0], SR9[1] - 0.9, SR9[2]] }),
  ]
  B.ujecie({
    od: N9b,
    krag: { p: na(5), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k9b)
      d.otworz(1)
      led(d, 'r', bl(t))
      d.barwiaca(null)
      d.etykiety(null)
      return { kadr: c, ust: zalane(ZOLTE, c) }
    },
  })
  const ramka = (p: V3, x: number, y: number): V3[] => [[-x, y], [x, y], [x, -y], [-x, -y]].map(([a, b]) => [p[0] + a, p[1] + b, p[2] + 0.3])
  B.N.push({ od: glo + 0.04, doo: zgl - 0.06, el: (t, c) => <Obwod t={t} od={glo + 0.04} doo={zgl - 0.06} kadr={c} P={ramka(G, 5.7, 0.55)} kol={CZERW} ods={0} /> })
  B.N.push({ od: wa9, doo: zgl - 0.06, el: (t, c) => <Obwod t={t} od={wa9} doo={zgl - 0.06} kadr={c} P={ramka(W, 5.7, 0.7)} kol={CZERW} ods={0} /> })
  B.napis('smugi zostają', T(9, 'zostają') - 0.1, glo - 0.36)
  B.podpis('głowica', [G[0] + 5.7, G[1], G[2] + 0.3], glo + 0.1, zgl - 0.1, 250, 110)
  B.podpis('wałek', [W[0] + 5.7, W[1], W[2] + 0.3], wa9 + 0.02, zgl - 0.1, 260, -70)
  B.napis('mogą być zużyte', T(9, 'mogą') - 0.05, zgl - 0.12)
  B.dz('druk', N9, 0.4, { dl: glo - N9 })
  B.dz('dotyk', glo + 0.1, 0.6)
  B.dz('dotyk', wa9 + 0.05, 0.6)

  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: SR9 })
  return q
}

const OKNA = ['druk-p3', 'druk-p3-szare', 'druk-z15', 'druk-z16', 'druk-z17', 'druk-z18', 'druk-z19b']

export const Gk420tRozmazujeSie = utworzFilm('GK420t', rozmazujeSie, ['druk-gk420t', ...OKNA])
export const Gc420tRozmazujeSie = utworzFilm('GC420t', rozmazujeSie, ['druk-gc420t', ...OKNA])
