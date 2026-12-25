import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, k, lerp } from '../hc100/wspolne'
import { Kursor, Obwod } from '../zd220/kableNakladki'
import { DRUK, monitorOkien, warstwa } from '../zd220/okna'
import { wysun } from './Docisk'
import { IOQ, bieg, jasno, lerp3, lot, type Kl } from './Film'
import { pasek } from './Goraco'
import { SKOK, SZER, WALEK, type Drukarka, type Tasma } from './model'
import { GORA200, GOTOWA, KL, RDY, kadry200, poz } from './Zestaw200'
import type { StanLcd } from './lcd200'
import { Budowa, SPOD, ZIEL, ZOLTE, cien, czyscGlowice, czyscWalek, haslo, miesz, otwarta, panel, przesunTasme, samaGlowica, scenaKoncowa, tylkoPustka, utworzFilm, wBok, wcis, zalane, type Koniec } from './Zestaw'
import type { Poza } from './Zasoby'

// ZT220 i ZT230: blady wydruk. Diody nie pokazują błędu (STATUS zielony), usterkę widać tylko na etykiecie.
// Motyw: gęstość. Wszystko, co mówi „blado” albo „czarno”, jest drukowane rastrem: im więcej farby, tym większe punkty, aż zleją się w pełną czerń.
// Przy lewym brzegu stoi pasek próbny z sześcioma polami. Każda czynność z lektora drukuje następne, gęstsze pole, a razem z nim gęstnieje tło kadru.
// Sceny też wchodzą rastrem, wiersz po wierszu od góry, tak jak druk. Ostatnie pole jest pełną czernią: zalewa kadr i dopiero z niej wychodzi zieleń.

/** gęstość pól paska: wydruk na początku, głowica, wałek, zaczernienie, prędkość, taśma */
const G = [0.13, 0.28, 0.44, 0.62, 0.8, 1]
/** gęstość rastra → zaczernienie nadruku na etykiecie w modelu */
const PKT: [number, number][] = [[0, 0.24], [0.13, 0.33], [0.28, 0.45], [0.44, 0.57], [0.62, 0.84], [0.8, 0.94], [1, 1]]
const nadruk = (g: number) => {
  let i = 0
  while (i < PKT.length - 2 && g > PKT[i + 1][0]) i++
  const [[a, u], [b, v]] = [PKT[i], PKT[i + 1]]
  return lerp(u, v, clamp01((g - a) / (b - a)))
}
const FARBA = '#101418'
/** szerokość paska próbnego (px) */
const WP = 132

// ───────────────────────── raster ─────────────────────────

type Tlo = { m: THREE.Mesh; uG: { value: THREE.Vector4 }; uK: { value: THREE.Color } }
const TLA = new WeakMap<Drukarka, Tlo>()
/** punkty rastra na tle za drukarką: s = stara gęstość, n = nowa, fr = dokąd od góry doszedł druk nowej (0..1) */
const kropki = (d: Drukarka, s: number, n = s, fr = 1, kol = '#AFBDC6') => {
  let q = TLA.get(d)
  if (!q) {
    const uG = { value: new THREE.Vector4() }
    const uK = { value: new THREE.Color() }
    const uR = { value: new THREE.Vector2(1920, 1080) }
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        uniforms: { uG, uK, uR },
        vertexShader: 'void main(){ gl_Position = vec4(position.xy * 2., .99999, 1.); }',
        fragmentShader: `uniform vec4 uG; uniform vec3 uK; uniform vec2 uR;
          void main(){
            vec2 p = gl_FragCoord.xy * (1920. / uR.x);
            float y = 1. - p.y / 1080.;
            float g = mix(uG.y, uG.x, smoothstep(uG.z - .03, uG.z + .03, y)) * mix(1., .4, smoothstep(0., .95, y));
            p = vec2(p.x - p.y, p.x + p.y) * .7071 / 23.;
            float s = .5 + .25 * (cos(6.28319 * p.x) + cos(6.28319 * p.y));
            float a = fwidth(s) * .8 + .001;
            gl_FragColor = vec4(uK, smoothstep(1. - g - a, 1. - g + a, s));
          }`,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      })
    )
    m.frustumCulled = false
    m.renderOrder = -6
    m.visible = false
    m.onBeforeRender = (r) => {
      const c = r.getRenderTarget()
      if (c) uR.value.set(c.width, c.height)
    }
    d.g.add(m)
    const t: Tlo = { m, uG, uK }
    d.poZeruj.push(() => (t.m.visible = false))
    TLA.set(d, t)
    q = t
  }
  q.m.visible = true
  q.uG.value.set(s, n, fr < 0.001 ? -1 : fr > 0.999 ? 2 : fr, 0)
  q.uK.value.set(kol)
}

const RASTRY = new WeakMap<THREE.Material, { value: THREE.Vector3 }>()
/** wielkie słowo wydrukowane rastrem: s = stara gęstość, n = nowa, fr = dokąd od góry doszedł druk nowej (0..1); wołać po narysowaniu słowa */
const raster = (d: Drukarka, tx: string, s: number, n = s, fr = 1) => {
  d.szerHasla(tx)
  const h = (d as unknown as { hasla: Map<string, { m: THREE.Mesh; w: number; h: number }> }).hasla.get(tx)!
  const mt = h.m.material as THREE.MeshBasicMaterial
  let u = RASTRY.get(mt)
  if (!u) {
    const v = { value: new THREE.Vector3(1, 1, 1) }
    const wym = { value: new THREE.Vector2(h.w, h.h) }
    mt.onBeforeCompile = (sh) => {
      sh.uniforms.uRas = v
      sh.uniforms.uWym = wym
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 uRas; uniform vec2 uWym;\nvoid main() {').replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        { float ry = (1. - vMapUv.y) * uWym.y - .09;
          float rg = mix(uRas.y, uRas.x, smoothstep(uRas.z - .03, uRas.z + .03, ry));
          if (rg < .995) {
            vec2 p = vMapUv * uWym / .058;
            p = vec2(p.x - p.y, p.x + p.y) * .7071;
            float s = .5 + .25 * (cos(6.28319 * p.x) + cos(6.28319 * p.y));
            float a = fwidth(s) * .8 + .001;
            // jasna farba zostaje na całej literze, więc kształt jest zawsze cały
            diffuseColor.a *= mix(.16 + .5 * rg, 1., smoothstep(1. - rg - a, 1. - rg + a, s));
          } }`
      )
    }
    mt.customProgramCacheKey = () => 'raster-slowa'
    mt.needsUpdate = true
    d.poZeruj.push(() => v.value.set(1, 1, 1))
    RASTRY.set(mt, v)
    u = v
  }
  u.value.set(s, n, fr <= 0 ? -1 : fr >= 1 ? 9 : lerp(-0.05, 1.06, fr))
}

const A0 = 40 // odstęp punktów w przejściu (px)
/** nowa scena wchodzi rastrem: punkty rosną wiersz po wierszu od góry (albo od lewej), aż się zleją */
const rastrem = (a: number, dl = 0.5, wBokR = false) => (t: number): string | null => {
  const u = (t - a) / dl
  if (u >= 1) return null
  if (u <= 0) return 'M0 0Z'
  const [N, M] = wBokR ? [1920, 1080] : [1080, 1920]
  const PAS = 0.5
  const ile = (p: number) => clamp01((u * (1 + PAS) - p / N) / PAS)
  let s = ''
  let pelne = 0
  for (let i = 0; i * A0 <= N + A0; i++) {
    const p = i * A0
    const x = ile(p)
    if (x <= 0) break
    if (x >= 1) {
      pelne = p
      continue
    }
    const r = A0 * 1.04 * (1 - (1 - x) ** 1.6)
    for (let j = i % 2 ? -1 : 0; j * A0 <= M + A0; j += 2) {
      const [cx, cy] = wBokR ? [p, j * A0] : [j * A0, p]
      s += `M${(cx - r).toFixed(1)} ${cy}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 1 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 1 ${(-2 * r).toFixed(1)} 0Z`
    }
  }
  if (pelne) s += wBokR ? `M0 0H${pelne}V1080H0Z` : `M0 0H1920V${pelne}H0Z`
  return s || 'M0 0Z'
}

/** promień punktu rastra o gęstości g przy odstępie a (punkty na przemian) */
const promien = (g: number, a: number) => (g >= 0.995 ? a * 1.05 : a * Math.min(0.99, Math.sqrt((2 * g) / Math.PI)))
/** pasek próbny: sześć pól, każde drukuje się od góry w swojej chwili P[i] = [od, ile trwa]; zalej = pola zlewają się w czerń */
const Pasek: React.FC<{ t: number; od: number; P: [number, number][]; zalej: number }> = ({ t, od, P, zalej }) => {
  const x = -(WP + 30) * (1 - k(t, od, od + 0.42, OUT))
  const z = k(t, zalej, zalej + 0.16, IN)
  const a = 11
  return (
    <svg width={WP + 30} height={1080} style={{ position: 'absolute', left: 0, top: 0, transform: `translateX(${x.toFixed(2)}px)`, filter: `drop-shadow(6px 0 14px rgba(19,32,43,${0.22 * (1 - z)}))` }}>
      <defs>
        {G.map((g, i) => {
          const r = promien(lerp(g, 1, z), a)
          return (
            <pattern key={i} id={`ras${i}`} width={2 * a} height={2 * a} patternUnits="userSpaceOnUse">
              {[[0, 0], [2 * a, 0], [0, 2 * a], [2 * a, 2 * a], [a, a]].map(([u, v], j) => <circle key={j} cx={u} cy={v} r={r} fill={FARBA} />)}
            </pattern>
          )
        })}
      </defs>
      <rect width={WP} height={1080} fill="#FBFBF8" />
      {G.map((_, i) => {
        const u = z > 0 ? 1 : k(t, P[i][0], P[i][0] + P[i][1], (v) => v)
        return <rect key={i} x={0} y={i * 180} width={WP} height={180 * u} fill={z >= 1 ? FARBA : `url(#ras${i})`} />
      })}
      {[1, 2, 3, 4, 5].map((i) => <rect key={i} x={0} y={i * 180 - 2} width={WP} height={4} fill="#FBFBF8" opacity={1 - z} />)}
    </svg>
  )
}
/** skala zaczernienia 0–30 jako rosnący raster; v = zaznaczona wartość */
const Skala: React.FC<{ t: number; od: number; doo: number; x: number; y: number; w: number; v: number }> = ({ t, od, doo, x, y, w, v }) => {
  const we = k(t, od, od + 0.34, OUT)
  const wy = k(t, doo - 0.16, doo, IN)
  const [a, H] = [11, 88]
  const n = Math.floor(w / a)
  const u = k(t, od + 0.08, od + 0.95, IO) // drukuje się od 0 do 30
  const R: React.ReactNode[] = []
  for (let i = 0; i <= n; i++) {
    if (i / n > u) break
    for (let j = i % 2; j * a <= H; j += 2) R.push(<circle key={`${i}-${j}`} cx={i * a} cy={j * a} r={promien(Math.min(1, (1.06 * i) / n), a)} fill={FARBA} />)
  }
  const mx = (w * v) / 30
  const zn = k(t, od + 0.5, od + 0.8, OUT)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, od, od + 0.12) * (1 - wy) }} fontFamily="InterHC, Inter, Arial, sans-serif">
      <defs>
        <clipPath id="skalaBl"><rect x={0} y={0} width={w} height={H} rx={10} /></clipPath>
      </defs>
      <g transform={`translate(${x} ${y + 60 * (1 - we) + 40 * wy})`}>
        <rect x={-46} y={-104} width={w + 92} height={H + 196} rx={26} fill="#FFFFFF" style={{ filter: 'drop-shadow(0 14px 30px rgba(19,32,43,.26))' }} />
        <rect width={w} height={H} rx={10} fill="#EDF1F3" />
        <g clipPath="url(#skalaBl)">{R}</g>
        {[0, 10, 20, 30].map((q) => <text key={q} x={(w * q) / 30} y={H + 62} textAnchor="middle" fontSize={50} fontWeight={700} fill={TUSZ}>{q}</text>)}
        <g transform={`translate(${mx} ${-14 - 26 * (1 - zn)})`} opacity={zn}>
          <path d="M-20 -26H20L0 4Z" fill={ZOLTE} stroke={TUSZ} strokeWidth={5} strokeLinejoin="round" />
          <text x={40} y={-14} fontSize={54} fontWeight={800} fill={TUSZ}>{v}</text>
        </g>
      </g>
    </svg>
  )
}

// ───────────────────────── własne części 3D ─────────────────────────

type Czesci = { film: THREE.Mesh; tas: THREE.Mesh[] }
const CZESCI = new WeakMap<Drukarka, Czesci>()
/** mokra warstwa alkoholu na wałku i dwa odcinki taśmy barwiącej (matowa i błyszcząca) */
const czesci = (d: Drukarka) => {
  let q = CZESCI.get(d)
  if (!q) {
    const film = new THREE.Mesh(
      new THREE.CylinderGeometry(0.765, 0.765, 1, 64, 1, true).rotateZ(Math.PI / 2),
      new THREE.MeshPhysicalMaterial({ color: '#A9C4D2', transparent: true, opacity: 0.32, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false })
    )
    // odcinek taśmy lekko wybrzuszony, żeby łapał światło
    const g = new THREE.PlaneGeometry(11.6, 3.6, 1, 24)
    const p = g.getAttribute('position')
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.42 * Math.cos((p.getY(i) / 3.6) * Math.PI))
    g.computeVertexNormals()
    const tas = [
      new THREE.MeshPhysicalMaterial({ color: '#17181A', roughness: 0.55, side: THREE.DoubleSide }),
      new THREE.MeshPhysicalMaterial({ color: '#0B0C0E', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }),
    ].map((m) => new THREE.Mesh(g, m))
    for (const m of tas) m.castShadow = true
    d.g.add(film, ...tas)
    const n: Czesci = { film, tas }
    const zeruj = () => {
      film.visible = false
      for (const m of tas) m.visible = false
      for (const w of [d.tasmy[1]]) {
        const mt = (w as unknown as { matG: THREE.MeshStandardMaterial }).matG
        mt.roughness = 0.62
        mt.color.set('#FFFFFF')
      }
    }
    zeruj()
    d.poZeruj.push(zeruj)
    CZESCI.set(d, n)
    q = n
  }
  return q
}
/** jedna etykieta stojąca przodem do kamery: środek w (x, Y); s, n = stara i nowa gęstość, fr = dokąd od góry doszedł nowy druk */
const etykieta = (w: Tasma, x: number, Y: number, z: number, s: number, n = s, fr = 1, szer = SZER) => {
  w.ustaw(0, SKOK, (u) => [z, Y + SKOK / 2 - u], x - szer / 2, SKOK, 'kod', { szer })
  w.gestosc({ od: -1e6, l: nadruk(s), p: nadruk(s) }, { od: fr <= 0 ? 1e6 : lerp(SKOK + 0.2, -0.2, fr), l: nadruk(n), p: nadruk(n) })
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const Z230 = H.w === 'ZT230'
  const { ED, DP } = kadry200(H)
  const L0 = H.LED(0)
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  const lcd = (d: Drukarka, s: StanLcd = RDY) => Z230 && d.lcd(s)
  const MOC = s8 + 0.5

  // ── chwile kroków: kiedy drukuje się kolejne pole paska
  const CA = T(3, 'przetrzyj') - 0.1
  const CB = T(3, 'końca', 2) + 0.2
  const SCH: [number, number] = [T(4, 'poczekaj') + 0.1, s5 - 0.5]
  const EA = Z230 ? T(5, 'naciśnij') - 0.36 : T(5, 'podnieś') - 0.36 // wjeżdża okno sterownika albo panel
  const DK = Z230 ? [0, 1, 2, 3].map((i) => T(5, 'zaczernienie') + 0.12 + i * 0.36) : [T(5, 'zaczernienie') + 0.16, T(5, 'kilka') + 0.12, T(5, 'zmienisz') + 0.06, T(5, 'sterowniku') + 0.12]
  const VK = Z230 ? [0, 1, 2].map((i) => T(6, 'druk') + 0.02 + i * 0.3) : [T(6, 'druk') + 0.12]
  const CIE = T(6, 'tym') - 0.2 // głowica od spodu
  const FOL = T(7, 'folii') - 0.05
  const CZARNO = s8 - 0.06
  const POLA: [number, number][] = [[s2 + 0.42, 0.34], [CB + 0.06, 0.3], [SCH[1] - 0.05, 0.3], [DK[0], DK[3] - DK[0] + 0.2], [T(6, 'grzeje') - 0.12, 0.34], [CZARNO - 0.14, 0.14]]
  /** gęstość tła: [stara, nowa, dokąd doszedł druk] */
  const gest = (t: number): [number, number, number] => {
    let i = 0
    while (i + 1 < POLA.length && t >= POLA[i + 1][0]) i++
    return i ? [G[i - 1], G[i], k(t, POLA[i][0], POLA[i][0] + POLA[i][1] + 0.3, IO)] : [G[0], G[0], 1]
  }
  /** tło kadru: raster o gęstości ostatniego pola */
  const tlo = (d: Drukarka, t: number) => {
    const [s, n, f] = gest(t)
    kropki(d, 0.12 + 0.6 * s, 0.12 + 0.6 * n, f)
  }

  // ═════ 1. Nazwa i etykiety drukują się na czarno; na „blado” farby brakuje: druk nazwy i kodów blednie wiersz po wierszu ═════
  const bla = T(1, 'blado')
  const ZOL = bla - 0.04
  const kod = T(1, 'kody')
  const k1: Kl[] = [
    { t: 0, az: 17, el: 6, d: 116, cel: [0, 21.4, 0], fov: 28 },
    { t: ZOL, az: 26, el: 6, d: 111, cel: [0, 21.4, 0], fov: 28 },
    { t: kod - 0.12, az: 27, el: 7, d: 108, cel: [0, 21.2, 0], fov: 28 },
    { t: T(1, 'ledwo') + 0.12, az: 6, el: 27, d: 27, cel: [1.9, 8.8, 21.4], fov: 28 },
    { t: s2 + 0.5, az: 0, el: 30, d: 23, cel: [1.9, 8.8, 21.6], fov: 28 },
  ]
  const w1 = haslo({ tx: H.w, ref: lot(1, k1, { dryf: 0 }), gora: GORA200, szer: 0.72 })
  const V1 = 14
  const P1 = (t: number) => 8 * SKOK + bieg(t, -0.6, s2 - 0.7, V1)
  const BL1 = P1(T(1, 'drukuje') - 0.28) + 1.75 // od tego miejsca taśmy druk jest blady
  const poza1 = (kol: boolean): Poza => (d, t) => {
    const c = lot(t, k1)
    panel(d, GOTOWA)
    lcd(d)
    d.etykiety({ posuw: P1(t), wystaje: 2.5 * SKOK, druk: 'druk', ugiecie: 0.8 })
    d.wydruk.gestosc({ od: -1e6, l: 1, p: 1 }, { od: BL1, l: nadruk(G[0]), p: nadruk(G[0]) })
    w1(d, c, 1 - k(t, kod - 0.16, kod - 0.04), FARBA)
    if (t < ZOL - 0.1) raster(d, H.w, 0.2, 1, k(t, 0.12, 1.15, (v) => v))
    else raster(d, H.w, 1, 0.24, k(t, ZOL - 0.02, ZOL + 0.5, (v) => v))
    if (kol) kropki(d, 0.3, 0.3, 1, '#E0A300')
    else kropki(d, 0.2)
    return { kadr: c, ust: kol ? zalane(ZOLTE, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: 0, poza: poza1(false) })
  B.ujecie({ od: ZOL, krag: { p: [1.9, 11.4, 19.4], dl: 0.42 }, poza: poza1(true) })
  B.napis('kody ledwo widać', T(1, 'ledwo') - 0.02, s2 - 0.06)
  B.dz('druk', 0, 0.55, { dl: s2 - 0.7 })
  B.dz('uderzenie', 1.1, 0.7)
  B.dz('lampka', ZOL, 0.8)
  B.dz('uderzenie', ZOL + 0.1, 0.8)
  B.dz('szum', kod + 0.1, 0.5)

  // ═════ 2–3a. Jedno ujęcie: pokrywa, głowica, taśma i etykiety na bok, metalowa rama ═════
  const otw = T(2, 'otwórz')
  const pok = T(2, 'pokrywę')
  const pod = T(2, 'podnieś')
  const wyj = T(2, 'wyjmij')
  const tas = T(2, 'taśmę')
  const ety = T(2, 'etykiety')
  const met = T(3, 'metalowej')
  const pot = T(3, 'potem')
  const RAMA: V3 = [10, 11.53, 17.1] // goły metal: oś wałka w boku ramy
  const N2 = s2 - 0.08
  const N3 = pot - 0.02
  const k2: Kl[] = [
    { t: N2, az: 26, el: 8, d: 96, cel: [0, 17, 2], fov: 28 },
    { t: otw, az: 34, el: 11, d: 78, cel: [1.4, 16, 4], fov: 28 },
    { t: pod, az: 48, el: 13, d: 54, cel: [3, 16, 7], fov: 28 },
    { t: tas, az: 56, el: 13, d: 47, cel: [3.6, 15.4, 8], fov: 28 },
    { t: ety + 0.3, az: 53, el: 15, d: 46, cel: [3.6, 14.6, 8], fov: 28 },
    { t: met, az: 62, el: 6, d: 27, cel: [6.8, 11.6, 15], fov: 28 },
    { t: N3 + 0.5, az: 56, el: 4, d: 24, cel: [6.6, 12, 15.2], fov: 28 },
  ]
  B.ujecie({
    od: N2,
    sc: rastrem(N2),
    poza: (d, t) => {
      panel(d, GOTOWA)
      lcd(d)
      d.otworz(k(t, otw - 0.02, pok + 0.4, IOQ))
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
        d.wydruk.gestosc({ od: -1e6, l: nadruk(G[0]), p: nadruk(G[0]) })
        d.wydruk.g.visible = w > -1.7
      } else {
        d.tasma.g.visible = d.wydruk.g.visible = false
        d.rolka.visible = false
      }
      tlo(d, t)
      const c = lot(t, k2)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: t < ety }) }
    },
  })
  B.napis('zacznij od głowicy', T(2, 'zacznij') - 0.04, otw - 0.08)
  B.napis('taśma i etykiety na bok', wyj + 0.06, s3 - 0.1)
  B.podpis('metalowa rama', RAMA, met - 0.06, N3 - 0.06, -420, -300)
  B.dz('szum', N2 + 0.06, 0.4)
  B.dz('druk', N2, 0.35, { dl: 0.5 })
  B.dz('wysun', s2 + 0.4, 0.5)
  B.dz('pokrywa', pok + 0.1, 0.8)
  B.dz('dzwignia', pod + 0.16, 0.9)
  B.dz('wysun', tas, 0.6)
  B.dz('nasun', ety + 0.2, 0.7)
  B.dz('dotyk', met, 0.9)
  B.dz('klik', met + 0.02, 0.5)

  // ═════ 3b. Brązowy pasek: patyczek od końca do końca ═════
  const alk = T(3, 'patyczkiem')
  const bra = T(3, 'brązowy')
  const odk = T(3, 'od')
  const k3: Kl[] = [
    { t: N3, az: 26, el: -20, d: 31, cel: [1.8, 18.6, 16], fov: 28 },
    { t: CA, ...SPOD, d: 23.4, cel: [0.6, 17.7, 16.4] },
    { t: CB, az: -6, el: -25, d: 23.4, cel: [3.8, 17.9, 16.4], fov: 28 },
    { t: s4 + 0.5, az: -14, el: -23, d: 26, cel: [3.2, 18.2, 16.2], fov: 28 },
  ]
  const spodU = () => jasno({ podloga: false, cienR: 12, cienCel: [2.7, 16.4, 16.2], klucz: [8, 18, 46], niebo: 1.2, otoczenie: 0.55, tlo: TLO })
  B.ujecie({
    od: N3,
    doo: s4 + 0.6,
    sc: rastrem(N3),
    poza: (d, t) => {
      samaGlowica(d)
      const x = czyscGlowice(d, t, CA, CB)
      if (t < CA) {
        // patyczek z alkoholem czeka pod początkiem paska
        const u = k(t, alk - 0.05, alk + 0.45, OUT)
        d.patyczek.visible = u > 0
        const z = 1 - k(t, CA - 0.26, CA, IO)
        d.patyczek.position.set(x - 9 * (1 - u), 16.0 - 2.2 * z - 6 * (1 - u), 16.8 + 1.6 * z)
      }
      tlo(d, t)
      const c = lot(t, k3)
      return { kadr: c, ust: spodU() }
    },
  })
  B.napis('alkohol izopropylowy', T(3, 'alkoholem') - 0.04, CA - 0.06)
  B.podpis('brązowy pasek', [6.6, 16.48, 16.14], bra - 0.04, odk - 0.1, 90, 220)
  B.napis('od końca do końca', odk - 0.04, s4 - 0.16)
  B.dz('szum', N3 + 0.06, 0.4)
  B.dz('druk', N3, 0.3, { dl: 0.5 })
  B.dz('wysun', CA, 0.5)
  B.dz('syk', CA + 0.3, 0.4)
  B.dz('klik', CB, 0.8)
  B.dz('druk', POLA[1][0], 0.5, { dl: 0.3 })

  // ═════ 4. Wałek pod głowicą; alkohol wysycha tak, jak go nałożono ═════
  const obr = T(4, 'obracając')
  const WA = T(4, 'wałek') - 0.36
  const WB = T(4, 'poczekaj') - 0.06
  const N4 = s4 - 0.08
  const k4: Kl[] = [
    { t: N4, az: 44, el: 22, d: 36, cel: [2.4, 13, 16], fov: 28 },
    { t: WA + 0.4, az: 32, el: 31, d: 25, cel: [2.0, 12.2, 17], fov: 28 },
    { t: WB, az: 20, el: 33, d: 23, cel: [2.6, 12.2, 17], fov: 28 },
    { t: s5 + 0.5, az: 6, el: 28, d: 20, cel: [2.2, 12, 17], fov: 28 },
  ]
  B.ujecie({
    od: N4,
    doo: s5 + 0.6,
    sc: rastrem(N4),
    poza: (d, t) => {
      d.otworz(1)
      otwarta(d, 1)
      d.tasma.g.visible = d.wydruk.g.visible = false
      d.rolka.visible = d.wieszak.visible = false
      const x = czyscWalek(d, t, WA, WB)
      const { film: f } = czesci(d)
      const [a, b] = [lerp(-3.6, 9.05, k(t, SCH[0], SCH[1], (v) => v)), Math.min(9.05, x)]
      f.visible = b - a > 0.05 && t > WA
      f.scale.x = Math.max(0.01, b - a)
      f.position.set((a + b) / 2, WALEK[1], WALEK[2])
      tlo(d, t)
      const c = lot(t, k4)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.napis('wałek', T(4, 'wałek') - 0.06, obr - 0.12)
  B.napis('obracaj ręką', obr - 0.04, T(4, 'poczekaj') - 0.08)
  B.napis('aż alkohol odparuje', T(4, 'aż') - 0.04, s5 - 0.12)
  B.dz('szum', N4 + 0.06, 0.4)
  B.dz('druk', N4, 0.3, { dl: 0.5 })
  B.dz('wysun', WA + 0.1, 0.4)
  B.dz('pokretlo', obr, 0.6)
  B.dz('syk', SCH[0] + 0.1, 0.4)
  B.dz('druk', POLA[2][0], 0.5, { dl: 0.3 })

  // ═════ 5–6a. BLADO w połowie gęstości; obok okno sterownika (ZT220) albo menu (ZT230): zaczernienie w górę, prędkość w dół ═════
  const N5 = s5 - 0.08
  const PODZ = 1200
  const X = (t: number) => PODZ * k(t, EA, EA + 0.5, IOQ)
  const KOL = 0.3125
  const ET = { az: -4, el: 17, d: 47, cel: [3.2, 9.6, 20.6] as V3, fov: 28 }
  const k5: Kl[] = [
    { t: N5, az: 20, el: 6, d: 110, cel: [0, 21.4, 0], fov: 28 },
    { t: EA - 0.04, az: 13, el: 6, d: 107, cel: [0, 21.3, 0], fov: 28 },
    { t: EA + 0.62, ...ET, cel: [4.1, 9.6, 20.6] },
    { t: s6, ...ET, az: 1, el: 18 },
    { t: CIE + 0.5, ...ET, az: 5, el: 20, d: 45 },
  ]
  const K5 = (t: number) => wBok(lot(t, k5), KOL * (X(t) / PODZ))
  const w5 = haslo({ tx: 'BLADO', ref: lot(EA - 0.2, k5, { dryf: 0 }), gora: GORA200, szer: 0.72 })
  /** droga etykiet: najpierw równy druk, potem jedna etykieta po każdym kroku zaczernienia, na końcu szybki druk, który zwalnia */
  const [VMAX, VMIN] = [27, 6]
  const VOD = s6 - 0.14
  const VST = VK[0] + 0.05 // tu zaczyna zwalniać
  const VKO = VK[VK.length - 1] + 0.25
  const szybko = (t: number) => {
    const a = Math.max(0, Math.min(t, VOD + 0.2) - VOD)
    const b = Math.max(0, Math.min(t, VST) - VOD - 0.2)
    const c = Math.max(0, Math.min(t, VKO) - VST)
    const e = Math.max(0, t - VKO)
    return (VMAX * a * a) / 0.4 + VMAX * b + VMAX * c + ((VMIN - VMAX) * c * c) / (2 * (VKO - VST)) + VMIN * e
  }
  const P5 = (t: number) => 20 * SKOK + 0.2 + bieg(t, N5 - 0.3, EA + 0.1, 9) + DK.reduce((s, a) => s + wysun(t, a + 0.02, a + 0.34, SKOK), 0) + szybko(t)
  const g5 = [G[2], ...DK.map((_, i) => lerp(G[2], G[3], (i + 1) / 4)), G[4]]
  const OD5 = [-1e6, ...DK.map((a) => P5(a) + 1.75 + 0.1), P5(VKO) + 1.75]
  const lcd5 = (t: number): StanLcd => {
    let s: StanLcd = RDY
    for (const z of KROKI) if (t >= z.t + 0.08) s = z.lcd
    return s
  }
  const KROKI: { t: number; kl: number; lcd: StanLcd }[] = Z230
    ? [
        { t: T(5, 'przycisk') + 0.02, kl: KL.lewy, lcd: { menu: 0 } },
        { t: T(5, 'ustawienia') + 0.1, kl: KL.ok, lcd: poz('DARKNESS', '15.0') },
        ...DK.map((t, i) => ({ t, kl: KL.wGore as number, lcd: poz('DARKNESS', `${16 + i}.0`) })),
        { t: s6 + 0.16, kl: KL.wPrawo, lcd: poz('PRINT SPEED', '6.0') },
        ...VK.map((t, i) => ({ t, kl: KL.wDol as number, lcd: poz('PRINT SPEED', `${5 - i}.0`) })),
      ]
    : []
  B.ujecie({
    od: N5,
    doo: CIE + 0.6,
    sc: rastrem(N5),
    poza: (d, t) => {
      const c = K5(t)
      panel(d, GOTOWA)
      lcd(d, lcd5(t))
      d.etykiety({ posuw: P5(t), wystaje: 2.5 * SKOK, druk: 'druk', ugiecie: 0.8 })
      const jest = OD5.map((od, i) => ({ od, g: g5[i] })).filter((q) => q.od < P5(t) + 1.75)
      d.wydruk.gestosc(...jest.slice(-5).map((q, i) => ({ od: i ? q.od : -1e6, l: nadruk(q.g), p: nadruk(q.g) })))
      w5(d, c, 1 - k(t, EA - 0.1, EA + 0.02), FARBA)
      raster(d, 'BLADO', 0.14, G[2], k(t, N5 + 0.34, N5 + 0.7, (v) => v))
      tlo(d, t)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.dz('szum', N5 + 0.06, 0.4)
  B.dz('druk', N5, 0.45, { dl: EA - N5 })
  B.dz('uderzenie', N5 + 0.44, 0.8)
  // lewa część kadru
  const lewa = (t: number) => {
    return X(t) > 1 ? `M0 0H${X(t).toFixed(1)}V1080H0Z` : 'M0 0Z'
  }
  const srL = (t: number) => (X(t) - PODZ / 2 - 960 + WP / 2) / 1920
  if (Z230) {
    const kP: Kl[] = [
      { t: EA, az: -7, el: 5, d: DP * 0.94, cel: [-8.05, 20.7, 21.3], fov: 28 },
      { t: DK[0], az: -2, el: 5, d: DP * 0.86, cel: [-8.05, 20.8, 21.3], fov: 28 },
      { t: CIE + 0.5, az: 6, el: 5, d: DP * 0.84, cel: [-8.05, 20.8, 21.3], fov: 28 },
    ]
    const pozaP: Poza = (d, t) => {
      panel(d, GOTOWA)
      d.lcd(lcd5(t))
      for (const kl of new Set(KROKI.map((z) => z.kl))) d.wcisnij(kl, Math.max(...KROKI.filter((z) => z.kl === kl).map((z) => wcis(t, z.t))))
      tlo(d, t)
      const c = wBok(lot(t, kP, { dryf: 0.4 }), srL(t))
      return { kadr: c, ust: jasno(cien(c)) }
    }
    B.ujecie({ od: EA, doo: CIE + 0.5, poza: pozaP, sc: lewa })
    for (const z of KROKI) {
      B.R.push({ i: z.kl, od: z.t - 0.08, doo: z.t + 0.1, poza: pozaP })
      B.dz('dotyk', z.t, 0.9)
      B.dz('klik', z.t + 0.02, 0.6)
    }
  } else {
    const M = monitorOkien([-46, 0, -4], 0)
    const kM: Kl[] = [
      M.kam(EA, 600, 60, { az: 5 }),
      M.kam(EA + 0.75, 640, 50, { az: 2 }),
      M.kam(s6, 630, 48.6, { az: 0 }),
      M.kam(CIE + 0.5, 626, 48, { az: -2 }),
    ]
    const pozaM: Poza = (d, t) => {
      const n = DK.filter((a) => t >= a).length
      const W = [warstwa('druk-zt220', DRUK)]
      if (n) W.push(warstwa(n === 4 && t >= s6 ? 'druk-z19b' : `druk-z${15 + n}`, DRUK))
      if (t >= VK[0]) W.push(warstwa('druk-p3', DRUK))
      d.op.pokazMonitor([-46, 0, -4], 0, { warstwy: W })
      const c = wBok(lot(t, kM, { dryf: 0.4 }), srL(t))
      return { kadr: c, ust: jasno({ ...cien(c), cienCel: [-46, 20, 0] }) }
    }
    B.ujecie({ od: EA, doo: CIE + 0.5, poza: pozaM, sc: lewa })
    const [PP, PZ] = [M.srodek(DRUK, DRUK.predk), M.srodek(DRUK, DRUK.zacz)]
    B.N.push({ od: DK[0] - 0.3, doo: s6 - 0.02, poza: pozaM, el: (t, c) => <Obwod t={t} od={DK[0] - 0.3} doo={s6 - 0.02} kadr={c} P={M.rogi(DRUK, DRUK.zacz)} kol={ZOLTE} ods={8} /> })
    B.N.push({ od: s6 + 0.14, doo: CIE + 0.1, poza: pozaM, el: (t, c) => <Obwod t={t} od={s6 + 0.14} doo={CIE + 0.1} kadr={c} P={M.rogi(DRUK, DRUK.predk)} kol={ZOLTE} ods={8} /> })
    B.N.push({
      od: EA + 0.5,
      doo: CIE + 0.1,
      poza: pozaM,
      el: (t, c) => {
        const a: V3 = [PZ[0] + 7.5, PZ[1] - 5, PZ[2]]
        const b: V3 = [PZ[0] + 3.7, PZ[1] - 0.1, PZ[2]]
        const e: V3 = [PP[0] + 3.7, PP[1] - 0.1, PP[2]]
        return <Kursor t={t} od={EA + 0.5} doo={CIE + 0.1} kadr={c} p={lerp3(lerp3(a, b, k(t, EA + 0.52, DK[0] - 0.08, IO)), e, k(t, s6 + 0.05, VK[0] - 0.14, IO))} klik={[...DK, ...VK]} />
      },
    })
    for (const a of [...DK, ...VK]) B.dz('klik', a, 0.8)
  }
  B.N.push({ od: EA, doo: CIE + 0.46, el: (t) => {
    // biała kreska podziału znika pod wchodzącym rastrem
    const u = clamp01((t - CIE) / 0.46)
    return <div style={{ position: 'absolute', left: X(t) - 5, top: `${100 * Math.min(1, u * 1.5)}%`, width: 10, bottom: 0, background: '#FFFFFF', opacity: X(t) > 8 ? 1 : 0 }} />
  } })
  const KN = { x: PODZ + (1920 - PODZ) / 2, y: 74, rozm: 54 }
  B.napis('wyższe zaczernienie', DK[0] - 0.26, (Z230 ? T(5, 'skala') : T(5, 'zmienisz')) - 0.1, KN)
  if (!Z230) B.napis('w sterowniku', T(5, 'zmienisz') - 0.02, T(5, 'skala') - 0.1, KN)
  B.napis('skala od 0 do 30', T(5, 'skala') - 0.02, s6 - 0.1, KN)
  B.napis('wolniejszy druk', VK[0] - 0.4, CIE - 0.02, KN)
  B.N.push({ od: T(5, 'skala') - 0.06, doo: s6 + 0.02, el: (t) => <Skala t={t} od={T(5, 'skala') - 0.06} doo={s6 + 0.02} x={WP + 96} y={850} w={PODZ - WP - 192} v={19} /> })
  B.dz('wysun', EA + 0.24, 0.6)
  for (const a of DK) B.dz('druk', a + 0.02, 0.5, { dl: 0.32 })
  B.dz('wysun', T(5, 'skala') + 0.02, 0.5)
  B.dz('klik', T(5, 'skala') + 0.6, 0.5)
  B.dz('druk', VOD, 0.5, { dl: CIE - VOD })

  // ═════ 6b. Im wolniej, tym głowica lepiej grzeje: pasek pod głowicą się rozgrzewa ═════
  const grz = T(6, 'grzeje')
  const k6: Kl[] = [
    { t: CIE, az: 22, el: -20, d: 30, cel: [2.4, 17, 16], fov: 28 },
    { t: grz, az: 4, el: -26, d: 21, cel: [2.4, 17.9, 16], fov: 28 },
    { t: s7 + 0.4, az: -5, el: -25, d: 21.6, cel: [2.4, 18.0, 16], fov: 28 },
  ]
  B.ujecie({
    od: CIE,
    doo: s7 + 0.5,
    sc: rastrem(CIE, 0.46),
    poza: (d, t) => {
      samaGlowica(d)
      pasek(d, 0.06 + 0.94 * k(t, T(6, 'głowica') - 0.05, grz + 0.3, IO))
      tlo(d, t)
      const c = lot(t, k6)
      return { kadr: c, ust: spodU() }
    },
  })
  B.napis('głowica lepiej grzeje', T(6, 'głowica') - 0.04, s7 - 0.12)
  B.dz('szum', CIE + 0.06, 0.4)
  B.dz('prad', T(6, 'głowica') + 0.1, 0.4)
  B.dz('druk', POLA[4][0], 0.5, { dl: 0.34 })

  // ═════ 7. Taśma barwiąca w drukarce, potem dwie etykiety: na papierze i na folii czerń zostawia inna taśma ═════
  const N7 = s7 - 0.08
  const N7b = T(7, 'musi') - 0.14
  const PAP = T(7, 'papieru')
  const k7: Kl[] = [
    { t: N7, az: 62, el: 12, d: 56, cel: [2, 16.6, 6], fov: 28 },
    { t: T(7, 'barwiącą'), az: 54, el: 14, d: 45, cel: [2.4, 17.2, 8], fov: 28 },
    { t: N7b + 0.5, az: 49, el: 15, d: 42, cel: [2.4, 17.2, 8.6], fov: 28 },
  ]
  B.ujecie({
    od: N7,
    doo: N7b + 0.6,
    sc: rastrem(N7),
    poza: (d, t) => {
      panel(d, GOTOWA)
      lcd(d)
      d.otworz(1)
      d.barwiaca({ posuw: 5 * (t - N7) })
      d.etykiety({ posuw: 30 * SKOK + 5 * (t - N7), wystaje: 4, druk: 'druk', ugiecie: 0.8 })
      d.wydruk.gestosc({ od: -1e6, l: nadruk(G[4]), p: nadruk(G[4]) })
      tlo(d, t)
      const c = lot(t, k7)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.podpis('taśma barwiąca', [5, 21.4, 12.4], T(7, 'taśmę') - 0.02, N7b - 0.08, 330, -190)
  B.dz('szum', N7 + 0.06, 0.35)
  B.dz('druk', N7, 0.25, { dl: 0.5 })
  const Y7 = 60
  const XE = [-5.3, 7.0]
  const k7b: Kl[] = [
    { t: N7b, az: 9, el: 3, d: 36, cel: [0, Y7 + 0.5, 0], fov: 28 },
    { t: PAP, az: 1, el: 1, d: 32, cel: [0, Y7 + 0.5, 0], fov: 28 },
    { t: s8 + 0.3, az: -5, el: 2, d: 31.4, cel: [0, Y7 + 0.5, 0], fov: 28 },
  ]
  // odcinek taśmy zjeżdża po etykiecie; za jego górnym brzegiem zostaje czarny druk
  const jazda = [[T(7, 'farba') - 0.1, PAP + 0.35], [T(7, 'inna', 2) - 0.1, FOL + 0.42]] as [number, number][]
  B.ujecie({
    od: N7b,
    doo: s8 + 0.5,
    sc: rastrem(N7b),
    poza: (d, t) => {
      tylkoPustka(d)
      const { tas: P } = czesci(d)
      XE.forEach((x, i) => {
        const [a, b] = jazda[i]
        const u = k(t, a, b, IO)
        const y = lerp(Y7 + 10.6, Y7 - 10.4, u)
        const fr = clamp01((Y7 + SKOK / 2 - (y + 1.6)) / SKOK)
        etykieta(d.tasmy[i], x, Y7, 0, 0.4, 1, fr)
        P[i].visible = u > 0 && u < 1
        P[i].position.set(x, y, 0.35)
      })
      const mt = (d.tasmy[1] as unknown as { matG: THREE.MeshStandardMaterial }).matG
      mt.roughness = 0.12
      mt.color.set('#DCE7EC')
      tlo(d, t)
      const c = lot(t, k7b, { dryf: 0.6 })
      return { kadr: c, ust: jasno({ podloga: false, klucz: [-14, 30, 44], cienCel: [0, Y7, 0], cienR: 20 }) }
    },
  })
  const xe = (t: number, i: number) => naEkran(lot(t, k7b, { dryf: 0 }), [XE[i], Y7, 0])[0]
  B.napis('taśma dobrana do etykiet', T(7, 'pasować') - 0.06, T(7, 'inna') - 0.1)
  B.napis('papier', T(7, 'inna') - 0.02, CZARNO - 0.06, { x: xe(PAP, 0) })
  B.napis('folia', T(7, 'inna', 2) - 0.06, CZARNO - 0.06, { x: xe(PAP, 1) })
  B.dz('szum', N7b + 0.06, 0.35)
  B.dz('nasun', jazda[0][0] + 0.55, 0.45)
  B.dz('nasun', jazda[1][0] + 0.55, 0.45)

  // ═════ 8. Ostatnie pole to pełna czerń: zalewa kadr, z niej wychodzi zieleń; GOTOWE; najniższe zaczernienie z wyraźnym drukiem ═════
  const got = T(8, 'gotowe')
  const zos = T(8, 'zostaw')
  const N8 = zos - 0.1
  const k8: Kl[] = [
    { t: CZARNO, az: -8, el: 4, d: Z230 ? 12.6 : 13.4, cel: ED, fov: 28 },
    { t: MOC + 0.06, az: -4, el: 4, d: Z230 ? 11.4 : 12.2, cel: ED, fov: 28 },
    { t: MOC + 0.7, az: 13, el: 6, d: 108, cel: [0, 21.5, 0], fov: 28 },
    { t: N8 + 0.5, az: 20, el: 6, d: 105, cel: [0, 21.5, 0], fov: 28 },
  ]
  const w8 = haslo({ tx: 'GOTOWE', ref: lot(got, k8, { dryf: 0 }), gora: GORA200, szer: 0.74 })
  const P8 = (t: number) => 40 * SKOK + bieg(t, MOC + 0.3, N8 + 0.6, 13)
  const poza8 = (kol: boolean): Poza => (d, t) => {
    const c = lot(t, k8)
    panel(d, GOTOWA)
    lcd(d)
    d.etykiety({ posuw: P8(t), wystaje: 2.5 * SKOK, druk: 'druk', ugiecie: 0.8 })
    if (kol) {
      w8(d, c, k(t, MOC + 0.56, MOC + 0.66) * (1 - k(t, N8 - 0.1, N8 + 0.03)), '#FFFFFF')
      raster(d, 'GOTOWE', 0.12, 1, k(t, MOC + 0.62, MOC + 1.0, (v) => v))
    }
    return { kadr: c, ust: zalane(kol ? ZIEL : FARBA, cien(c)) }
  }
  B.ujecie({ od: CZARNO, doo: MOC + 0.6, sc: rastrem(CZARNO, 0.34, true), poza: poza8(false) })
  B.ujecie({ od: MOC, doo: N8 + 0.6, krag: { p: L0, dl: 0.42 }, poza: poza8(true) })
  B.podpis('czarne, równe kreski', [2.4, 8.6, 21.2], T(8, 'czarne') + 0.3, N8 - 0.04, 420, 40)
  B.dz('druk', CZARNO - 0.1, 0.8, { dl: 0.4 })
  B.dz('uderzenie', CZARNO + 0.2, 0.8)
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.7, 1)
  B.dz('druk', MOC + 0.3, 0.4, { dl: N8 - MOC })
  // cztery wydruki z rosnącym zaczernieniem: ramka schodzi do najniższego, na którym druk jest jeszcze czarny
  const Y8 = 90
  const Z8 = [17, 19, 21]
  const G8 = [0.42, 1, 1]
  const X8 = (i: number) => (i - 1) * 9.6
  const naj = T(8, 'najniższe')
  const prz = T(8, 'druk')
  const wyr = T(8, 'wyraźny')
  const k8b: Kl[] = [
    { t: N8, az: 8, el: 3, d: 40, cel: [0, Y8 - 0.2, 0], fov: 28 },
    { t: prz, az: 0, el: 1, d: 35.4, cel: [0, Y8 - 0.2, 0], fov: 28 },
    { t: s9 + 0.4, az: -4, el: 1, d: 34.8, cel: [0, Y8 - 0.2, 0], fov: 28 },
  ]
  const POZ8: [number, number][] = [[naj - 0.1, 2], [naj + 0.42, 1], [naj + 1.0, 0], [prz + 0.1, 1]]
  const gdzie8 = (t: number) => POZ8.reduce((v, [a, x], i) => (i ? lerp(v, x, k(t, a, a + 0.24, IO)) : x), 2)
  const poza8b: Poza = (d, t) => {
    tylkoPustka(d)
    G8.forEach((g, i) => {
      const u = k(t, N8 + 0.1 + i * 0.12, N8 + 0.62 + i * 0.12, (v) => v)
      etykieta(d.tasmy[i], X8(i), Y8, 0, 0, g, u, 8.4)
    })
    kropki(d, 0.16)
    const c = lot(t, k8b, { dryf: 0.5 })
    return { kadr: c, ust: jasno({ podloga: false, klucz: [-14, 30, 44], cienCel: [0, Y8, 0], cienR: 24 }) }
  }
  B.ujecie({ od: N8, doo: s9 + 0.5, sc: rastrem(N8), poza: poza8b })
  B.N.push({
    od: N8 + 0.3,
    doo: s9 + 0.1,
    poza: poza8b,
    el: (t, c) => {
      const o = 1 - k(t, s9 - 0.14, s9 + 0.04)
      const q = gdzie8(t)
      const [x0, y0] = naEkran(c, [X8(q) - 4.5, Y8 + SKOK / 2 + 0.3, 0])
      const [x1, y1] = naEkran(c, [X8(q) + 4.5, Y8 - SKOK / 2 - 0.3, 0])
      const zie = k(t, wyr - 0.1, wyr + 0.16)
      const r = k(t, naj - 0.14, naj + 0.06, OUT)
      return (
        <div style={{ position: 'absolute', inset: 0, opacity: o }}>
          {Z8.map((z, i) => {
            const [x, y] = naEkran(c, [X8(i), Y8 - SKOK / 2 - 0.9, 0])
            const w = k(t, N8 + 0.3 + i * 0.08, N8 + 0.55 + i * 0.08, OUT)
            const wyb = clamp01(1 - Math.abs(q - i)) * r
            return <div key={z} style={{ position: 'absolute', left: x - 150, width: 300, top: y + 24 * (1 - w), textAlign: 'center', fontSize: 132, lineHeight: 1, fontWeight: 800, letterSpacing: '-0.03em', color: miesz(TUSZ, ZIEL, wyb * zie), opacity: w * lerp(0.5, 1, wyb) }}>{z}</div>
          })}
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: r }}>
            <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={18} fill="none" stroke={miesz(ZOLTE, ZIEL, zie)} strokeWidth={14} />
          </svg>
        </div>
      )
    },
  })
  B.napis('najniższe zaczernienie', naj - 0.06, prz - 0.08)
  B.napis('druk jeszcze wyraźny', prz + 0.02, s9 - 0.12)
  B.dz('szum', N8 + 0.06, 0.4)
  B.dz('druk', N8, 0.4, { dl: 1 })
  for (const [a] of POZ8) B.dz('klik', a + 0.16, 0.7)
  B.dz('lampka', wyr, 0.7)

  // ═════ 9. Dalej blado: farba znika ze słowa, głowica z przetartym paskiem; plansza serwisu ═════
  const zuz = T(9, 'zużyta')
  const glo = T(9, 'głowica')
  const zgl = T(9, 'zgłoś')
  const N9 = s9 - 0.06
  const N9b = glo - 0.12
  const k9: Kl[] = [
    { t: N9, az: -14, el: 6, d: 110, cel: [0, 21.4, 0], fov: 28 },
    { t: N9b + 0.5, az: -20, el: 6, d: 106, cel: [0, 21.4, 0], fov: 28 },
  ]
  const w9 = haslo({ tx: 'BLADO', ref: lot(N9 + 0.6, k9, { dryf: 0 }), gora: GORA200, szer: 0.72 })
  B.ujecie({
    od: N9,
    doo: N9b + 0.6,
    sc: rastrem(N9),
    poza: (d, t) => {
      const c = lot(t, k9)
      panel(d, GOTOWA)
      lcd(d)
      const p = 9 * (t - N9)
      d.etykiety({ posuw: 50 * SKOK + p, wystaje: 2.5 * SKOK, druk: 'druk', ugiecie: 0.8 })
      d.wydruk.gestosc({ od: -1e6, l: nadruk(G[0]), p: nadruk(G[0]) })
      w9(d, c, 1 - k(t, N9b - 0.1, N9b + 0.03), FARBA)
      raster(d, 'BLADO', 1, 0.24, k(t, N9 + 0.3, N9 + 0.75, (v) => v))
      kropki(d, 0.2)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  const k9b: Kl[] = [
    { t: N9b, az: 20, el: -21, d: 29, cel: [2.4, 17, 16], fov: 28 },
    { t: zuz + 0.1, az: 3, el: -27, d: 15.5, cel: [2.8, 16.5, 16], fov: 28 },
    { t: zgl + 0.4, az: -6, el: -26, d: 14.5, cel: [3.0, 16.5, 16], fov: 28 },
  ]
  B.ujecie({
    od: N9b,
    sc: rastrem(N9b),
    poza: (d, t) => {
      samaGlowica(d)
      d.zuzycie(1)
      kropki(d, 0.2)
      const c = lot(t, k9b)
      return { kadr: c, ust: spodU() }
    },
  })
  B.podpis('zużyta głowica', [4.6, 16.48, 16.14], zuz - 0.12, zgl - 0.16, 180, 230)
  B.dz('szum', N9 + 0.06, 0.4)
  B.dz('druk', N9, 0.4, { dl: 1 })
  B.dz('uderzenie', N9 + 0.4, 0.7)
  B.dz('szum', N9b + 0.06, 0.4)
  B.dz('lampka', zuz - 0.1, 0.7)

  // pasek próbny: wjeżdża z pierwszym, bladym polem i zostaje do pełnej czerni
  B.N.push({ od: s2 + 0.1, doo: MOC, el: (t) => <Pasek t={t} od={s2 + 0.1} P={POLA} zalej={CZARNO} /> })

  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: [2.8, 16.5, 16.2] })
  return q
}

export const Zt220BladyWydruk = utworzFilm('ZT220', film, ['druk-zt220', 'druk-z16', 'druk-z17', 'druk-z18', 'druk-z19', 'druk-z19b', 'druk-p3'])
export const Zt230BladyWydruk = utworzFilm('ZT230', film)
