import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, OUT, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { Obwod } from '../zd220/kableNakladki'
import { DRUK, monitorOkien, warstwa } from '../zd220/okna'
import { wlasnaTasma, type Nadruk } from './CoDruga'
import { IOQ, PR, jasno, lerp3, lot, type Kl } from './Film'
import { ET_X, KAL_SZER, KAL_X, PODKLAD, SKOK, SZER, TRZ_P, TRZ_T, plotno, tor, torKalki, type Drukarka, type Wersja } from './model'
import { DOM, kabel, naGl, postaw, type Stan } from './Nieoryginalna200'
import { GORA200, GOTOWA, RDY } from './Zestaw200'
import { NAW_KAT, ZIEL, ZOLTE, cien, haslo, nawlekanie, panel, scenaKoncowa, startPrzyciskiem, tylkoPustka, utworzFilm, zalane, type Budowa, type Haslo, type Koniec, type Ujecie } from './Zestaw'
import type { Poza } from './Zasoby'

// ZT220 i ZT230: etykiety wychodzą puste. Diody nie pokazują błędu: STATUS świeci na zielono, żółty kadr to samo ostrzeżenie filmu.
// Motyw: biel, w której czegoś brakuje. Druk schodzi z wielkich słów i zostaje sam kontur z białym środkiem; tak samo, konturem, narysowana jest
// taśma barwiąca, której nie ma w drukarce. Sceny zmienia czysta etykieta: rośnie na cały kadr i zjeżdża dołem. Kontur zapełnia się drukiem
// dopiero wtedy, gdy taśma leży w drukarce farbą do etykiety.

const PAPIER = '#FBFBF8'
const lin = (x: number) => x
type Pkt = [number, number]

// ───────────────────────── wielkie słowo: kontur, który zapełnia się drukiem ─────────────────────────

type Glif = { m: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; w: number; h: number; dy: number; szer: number }
const GLIFY = new WeakMap<Drukarka, Map<string, Glif>>()
const glif = (d: Drukarka, tx: string): Glif => {
  let M = GLIFY.get(d)
  if (!M) GLIFY.set(d, (M = new Map()))
  const jest = M.get(tx)
  if (jest) return jest
  const R = 640
  const MA = 60
  const czcionka = (c: CanvasRenderingContext2D) => {
    c.font = `800 ${R}px InterHC, Inter, Arial, sans-serif`
    c.textAlign = 'left'
    c.textBaseline = 'alphabetic'
  }
  const c0 = plotno(8, 8).getContext('2d')!
  czcionka(c0)
  const szer = (x: string) => c0.measureText(x).width
  // litery stoją trochę luźniej niż w pełnym słowie, żeby kontury sąsiednich liter się nie stykały
  const L = [...tx].map((l, i) => ({ l, x: szer(tx.slice(0, i + 1)) - szer(l) + i * 8 }))
  const cap = c0.measureText('H').actualBoundingBoxAscent
  const pier = c0.measureText(tx[0]).actualBoundingBoxLeft
  const ost = L[L.length - 1]
  const ink = pier + ost.x + c0.measureText(ost.l).actualBoundingBoxRight
  const [W, H] = [Math.ceil(ink) + 2 * MA, Math.ceil(cap) + 2 * MA]
  const [q, z] = [plotno(W, H), plotno(W, H)]
  const [c, s] = [q.getContext('2d')!, z.getContext('2d')!]
  czcionka(c)
  const litery = (x: CanvasRenderingContext2D) => { for (const { l, x: a } of L) x.fillText(l, MA + pier + a, MA + cap) }
  const GR = 0.062 * cap // grubość konturu, cała do środka litery
  // kontur powstaje z gotowego kształtu litery (tło przesunięte w koło o GR); obrys czcionki ma w środku P, R i A zbędne linie
  const o = plotno(W, H)
  const t = o.getContext('2d')!
  czcionka(t)
  t.fillStyle = '#00FF00'
  t.fillRect(0, 0, W, H)
  t.globalCompositeOperation = 'destination-out'
  litery(t)
  for (const r of [GR, GR * 0.5]) for (let n = 0; n < 72; n++) s.drawImage(o, r * Math.cos((n * Math.PI) / 36), r * Math.sin((n * Math.PI) / 36))
  s.globalCompositeOperation = 'destination-out'
  s.drawImage(o, 0, 0)
  c.fillStyle = '#000000'
  c.fillRect(0, 0, W, H)
  c.globalCompositeOperation = 'lighter'
  c.fillStyle = '#FF0000'
  litery(c)
  c.drawImage(z, 0, 0)
  const map = new THREE.CanvasTexture(q)
  map.anisotropy = 16
  const mat = new THREE.ShaderMaterial({
    uniforms: { m: { value: map }, kol: { value: new THREE.Color() }, sr: { value: new THREE.Color() }, kr: { value: 1 }, krS: { value: 1 }, f: { value: new THREE.Vector2() }, cap: { value: new THREE.Vector2(1 - MA / H, 1 - (MA + cap) / H) } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D m; uniform vec3 kol; uniform vec3 sr; uniform float kr; uniform float krS; uniform vec2 f; uniform vec2 cap; varying vec2 v;
      void main(){
        vec4 q = texture2D(m, v);
        float y = (cap.x - v.y) / (cap.x - cap.y); // 0 = góra wersalików, 1 = dół
        float e = max(fwidth(y), .0005) * .7;
        float pel = smoothstep(f.x - e, f.x + e, y) * (1. - smoothstep(f.y - e, f.y + e, y));
        float tusz = max(q.g, q.r * pel);
        float al = max(tusz, q.r * krS);
        if (al * kr < .002) discard;
        gl_FragColor = vec4(mix(sr, kol, clamp(tusz / max(al, .001), 0., 1.)), al * kr);
      }`,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat)
  m.renderOrder = -2
  m.visible = false
  d.g.add(m)
  d.poZeruj.push(() => (m.visible = false))
  const g: Glif = { m, w: W / cap, h: H / cap, dy: (H / 2 - MA - cap / 2) / -cap, szer: ink / cap }
  M.set(tx, g)
  return g
}
type Stan2 = { kr: number; /** zapełniony kawałek słowa od góry [od, do] w 0..1 */ pel: [number, number]; kol: string; /** środek pustej litery (brak = widać tło) */ sr?: string }
/** wielkie słowo za drukarką: pusty kontur z białym środkiem, a w odcinku pel pełny druk */
const kontur = (q: Haslo) => {
  const w = haslo(q)
  return (d: Drukarka, c: Kadr, o: Stan2) => {
    if (o.kr <= 0.003) return
    const g = glif(d, q.tx)
    const M = w.miejsce(d)
    const h = Math.min(M.h, M.w / g.szer)
    const W = g.szer * h
    let mar = 1
    for (const s of [-1, 1])
      for (const v of [-1, 1]) {
        const [x, y] = naEkran(c, [M.poz[0] + (s * W * Math.cos(M.a)) / 2, M.poz[1] + (v * h) / 2, M.poz[2] - (s * W * Math.sin(M.a)) / 2])
        mar = Math.min(mar, x / 1920, 1 - x / 1920, y / 1080, 1 - y / 1080)
      }
    const kr = o.kr * k(mar, 0.012, 0.03, lin)
    if (kr <= 0.003) return
    g.m.visible = true
    g.m.position.set(M.poz[0], M.poz[1] + g.dy * h, M.poz[2])
    g.m.scale.set(g.w * h, g.h * h, 1)
    g.m.rotation.set(0, M.a, 0)
    const u = g.m.material.uniforms
    const brzeg = (x: number) => (x <= 0 ? -1 : x >= 1 ? 2 : lerp(-0.03, 1.03, x))
    u.f.value.set(brzeg(o.pel[0]), brzeg(o.pel[1]))
    u.kol.value.set(o.kol)
    u.sr.value.set(o.sr ?? o.kol)
    u.krS.value = o.sr ? 1 : 0
    u.kr.value = kr
  }
}

// ───────────────────────── przejście: czysta etykieta rośnie i zjeżdża dołem ─────────────────────────

const ROS = 0.24
const ZJ = 0.4
const PRZ = 34 // przerwa między etykietami (px)
const gorna = (t: number, a: number) => lerp(-90, 1080 + PRZ + 8, k(t, a + ROS + 0.03, a + ROS + ZJ, Easing.bezier(0.45, 0, 0.7, 0.85)))
/** nowa scena odsłania się nad etykietą, która zjeżdża z kadru */
const odslon = (a: number): Ujecie['sc'] => (t) => {
  const y = gorna(t, a) - PRZ
  return y >= 1080 ? null : y <= 0 ? 'M0 0Z' : `M0 0H1920V${(y + 1).toFixed(1)}H0Z`
}
const KON = ROS + ZJ + 0.05
type Rogi4 = (c: Kadr, t: number) => Pkt[]
/** rog = rogi etykiety w starej scenie: lewy górny, prawy górny, prawy dolny, lewy dolny */
const zmiana = (B: Budowa, a: number, rog: Rogi4, poza: Poza) => {
  B.N.push({
    od: a,
    doo: a + ROS + ZJ,
    poza,
    el: (t, c) => {
      if (t < a + ROS) {
        const u = k(t, a, a + ROS, IN)
        const P = rog(c, t).map((p, i) => [lerp(p[0], [-70, 1990, 1990, -70][i], u), lerp(p[1], [-90, -90, 1170, 1170][i], u)])
        return (
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, a, a + 0.1) }}>
            <path d={`M${P.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`} fill={PAPIER} stroke={PODKLAD} strokeWidth={lerp(5, PRZ, u)} strokeLinejoin="round" />
          </svg>
        )
      }
      const y = gorna(t, a)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          <rect x={0} y={y - PRZ} width={1920} height={1500} fill={PODKLAD} />
          <rect x={0} y={y} width={1920} height={1500} fill={PAPIER} />
        </svg>
      )
    },
  })
  B.dz('wysun', a + 0.12, 0.55)
  B.dz('uderzenie', a + ROS, 0.55)
  B.dz('druk', a + ROS + 0.03, 0.42, { dl: ZJ })
}

// ───────────────────────── pas etykiet ─────────────────────────

/** etykiety wychodzą ze szczeliny, opadają na podłogę i jadą po niej w stronę kamery */
const JEZYK = (() => {
  const D = 0.1
  const P: Pkt[] = [[18.95, 12.42]]
  let a = 0.05
  let [z, y] = P[0]
  for (let i = 0; i < 1400; i++) {
    const R = 6
    const dol = 0.12 + R * (1 - Math.cos(a)) // stąd zaczyna się wygięcie do poziomu
    if (y > dol + 0.02) a = Math.max(-1, a - 0.07 * D)
    else a = Math.min(0, a + D / R)
    z += Math.cos(a) * D
    y = Math.max(0.12, y + Math.sin(a) * D)
    P.push([z, y])
  }
  return (s: number): Pkt => {
    if (s <= 0) return tor(s)
    const f = s / D
    const i = Math.min(P.length - 2, Math.floor(f))
    const g = Math.min(1, f - i)
    return [lerp(P[i][0], P[i + 1][0], g), lerp(P[i][1], P[i + 1][1], g)]
  }
})()
const GLOW = -1.75 // tu leży linia druku
/** nazwy i zapis jak na wydruku konfiguracji ZT200; na końcu numer oprogramowania */
const USTAW: [string, string][] = [['+10.0', 'DARKNESS'], ['4.0 IPS', 'PRINT SPEED'], ['+000', 'TEAR OFF'], ['TEAR OFF', 'PRINT MODE'], ['GAP/NOTCH', 'MEDIA TYPE'], ['THERMAL-TRANS.', 'PRINT METHOD'], ['V72.20.25Z <-', 'FIRMWARE']]
const DALSZE: [string, string][] = [['832', 'PRINT WIDTH'], ['39.0IN 989MM', 'MAXIMUM LENGTH'], ['CONNECTED', 'USB COMM.'], ['<~> 7EH', 'CONTROL CHAR'], ['<^> 5EH', 'COMMAND CHAR'], ['<,> 2CH', 'DELIM./CHAR'], ['ZPL II', 'ZPL MODE']]
const tekst = (T: [string, string][]): Nadruk => (c, s) => {
  c.fillStyle = '#15171A'
  c.font = `700 ${0.5 * s}px Menlo, Consolas, monospace`
  c.textAlign = 'left'
  T.forEach(([w, u], i) => {
    c.fillText(w, 0.6 * s, (0.9 + i * 0.63) * s)
    c.fillText(u, 5.6 * s, (0.9 + i * 0.63) * s)
  })
}
/** p = ile cm wystaje (koniec pasa to brzeg etykiety); e = dokąd sięga druk (brak = wszystko puste) */
const pas = (d: Drukarka, p: number, co: 'puste' | 'druk' | 'ustaw' = 'puste', e = p) => {
  d.etykiety({ posuw: p, wystaje: GLOW, druk: 'puste' })
  const g = co === 'puste' ? GLOW : Math.min(p, Math.max(GLOW, e))
  if (p - g > 0.02) d.tasmy[1].ustaw(g, p, JEZYK, ET_X, p, 'puste')
  if (g > GLOW + 0.02) (co === 'ustaw' ? wlasnaTasma(d, 'puste200-ustawienia', () => [tekst(USTAW), tekst(DALSZE)]) : d.tasmy[2]).ustaw(GLOW, g, JEZYK, ET_X, p, 'druk')
}
/** rogi n-tej całej etykiety licząc od szczeliny (0 = ta w szczelinie) */
const rogi = (p: number, n: number): V3[] => {
  const sB = (((p % SKOK) + SKOK) % SKOK) + n * SKOK
  const r = (x: number, s: number): V3 => { const [z, y] = JEZYK(s); return [ET_X + x, y + 0.03, z] }
  return [r(0.2, sB - SKOK + 0.15), r(SZER - 0.2, sB - SKOK + 0.15), r(SZER - 0.2, sB - 0.15), r(0.2, sB - 0.15)]
}

// ───────────────────────── brakująca taśma barwiąca jako kontur ─────────────────────────

const otoczka = (P: Pkt[]): Pkt[] => {
  const S = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const x = (o: Pkt, a: Pkt, b: Pkt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const pol = (Q: Pkt[]) => {
    const w: Pkt[] = []
    for (const p of Q) {
      while (w.length > 1 && x(w[w.length - 2], w[w.length - 1], p) <= 0) w.pop()
      w.push(p)
    }
    return w.slice(0, -1)
  }
  return [...pol(S), ...pol(S.reverse())]
}
const sciezka = (P: Pkt[]) => `M${P.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`
/** rolka, gilza i taśma między nimi: rys = jak daleko narysowany kontur, biel = krycie środka, kr = krycie konturu */
const BrakTasmy: React.FC<{ c: Kadr; w: Wersja; kat?: number; rys: number; biel: number; kr: number; /** krycie taśmy między rolkami */ pas?: number }> = ({ c, w, kat = 0, rys, biel, kr, pas: krP = 1 }) => {
  if (kr < 0.01) return null
  const T = torKalki(3.5, 1.62, kat, w)
  const [x0, x1] = [KAL_X, KAL_X + KAL_SZER]
  const walec = ([z, y]: [number, number], r: number) => {
    const O = [x0, x1].map((x) => Array.from({ length: 48 }, (_, i): Pkt => { const a = (i / 48) * 2 * Math.PI; return naEkran(c, [x, y + r * Math.sin(a), z + r * Math.cos(a)]) }))
    return [sciezka(otoczka(O.flat())), sciezka(O[1])]
  }
  const S = Array.from({ length: 70 }, (_, i) => (T.L * i) / 69)
  const bok = (x: number) => S.map((s): Pkt => { const [z, y] = T.p(s); return naEkran(c, [x, y, z]) })
  const D = [sciezka([...bok(x1), ...bok(x0).reverse()]), ...walec(TRZ_T, 3.5), ...walec(TRZ_P, 1.62)]
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: kr }}>
      {D.map((q, i) => (
        <path key={i} d={q} opacity={i ? 1 : krP} pathLength={1} strokeDasharray={`${rys} 1.2`} fill={PAPIER} fillOpacity={0.72 * biel} stroke={TUSZ} strokeWidth={7} strokeLinejoin="round" />
      ))}
    </svg>
  )
}

// ───────────────────────── próba paznokciem ─────────────────────────

const Y = 60
const PUSTKA = { podloga: false, klucz: [-14, 100, 30] as V3, cienCel: [0, Y, 0] as V3, cienR: 20 }
const ROWEK = '#D3D8DB'
const KRESKA = '#15171A'
const RYSA: V3[] = Array.from({ length: 61 }, (_, i): V3 => {
  const u = i / 60
  return [lerp(-3.5, 3.7, u), Y + 0.02, lerp(1.25, -1.15, u) + 0.24 * Math.sin(u * 4.2) + 0.012 * Math.sin(u * 31)]
})
/** ślad paznokcia; zwęża się na końcach. cie = dokąd (0..1) już ściemniał */
const Rysa: React.FC<{ c: Kadr; ile: number; cie?: number }> = ({ c, ile, cie = 0 }) => {
  if (ile <= 0.01) return null
  const P = RYSA.slice(0, Math.max(2, Math.round(ile * 60) + 1)).map((p) => naEkran(c, p))
  const bok = (z: number) => P.map(([x, y], i): Pkt => {
    const [a, b] = [P[Math.max(0, i - 1)], P[Math.min(P.length - 1, i + 1)]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const w = 14 * Math.min(1, 0.25 + i / 5, 0.25 + (P.length - 1 - i) / 4) * (0.94 + 0.06 * Math.sin(i * 1.1))
    return [x - (z * w * (b[1] - a[1])) / l, y + (z * w * (b[0] - a[0])) / l]
  })
  const D = sciezka([...bok(1), ...bok(-1).reverse()])
  const x = lerp(P[0][0] - 30, P[P.length - 1][0] + 30, cie)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
      <path d={D} fill={ROWEK} />
      {cie > 0.001 && (
        <>
          <clipPath id="ciemna200"><rect x={0} y={0} width={Math.max(0, x)} height={1080} /></clipPath>
          <path d={D} fill={KRESKA} clipPath="url(#ciemna200)" />
        </>
      )}
    </svg>
  )
}
/** jedna czysta etykieta w pustej przestrzeni */
const sama = (K: Kl[]): Poza => (d, t) => {
  tylkoPustka(d)
  d.tasmy[0].ustaw(-SKOK / 2 - 0.15, SKOK / 2 + 0.15, (s) => [s, Y], -SZER / 2, SKOK / 2, 'puste')
  return { kadr: lot(t, K, { dryf: 0.4 }), ust: jasno(PUSTKA) }
}
const ROGI_SAMEJ: V3[] = [[-SZER / 2 + 0.2, Y, -SKOK / 2 + 0.15], [SZER / 2 - 0.2, Y, -SKOK / 2 + 0.15], [SZER / 2 - 0.2, Y, SKOK / 2 - 0.15], [-SZER / 2 + 0.2, Y, SKOK / 2 - 0.15]]

// ───────────────────────── taśma barwiąca o dwóch stronach: matowa farba i błyszcząca folia ─────────────────────────

const N1 = 200
const N2 = 14
type Dwie = { g: THREE.Group; geo: THREE.BufferGeometry }
const DWIE = new WeakMap<Drukarka, Dwie>()
const [F_OD, F_DO] = [0.6, 12.2] // odcinek taśmy z napisem FARBA (cm od rolki)
const dwieStrony = (d: Drukarka): Dwie => {
  let q = DWIE.get(d)
  if (q) return q
  const geo = new THREE.BufferGeometry()
  const n = (N1 + 1) * (N2 + 1)
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2))
  const I: number[] = []
  for (let i = 0; i < N1; i++)
    for (let j = 0; j < N2; j++) {
      const a = i * (N2 + 1) + j
      I.push(a, a + N2 + 1, a + 1, a + 1, a + N2 + 1, a + N2 + 2)
    }
  geo.setIndex(I)
  const s = 100
  const p = plotno(KAL_SZER * s, (F_DO - F_OD) * s)
  const c = p.getContext('2d')!
  c.fillStyle = '#0D0E10'
  c.fillRect(0, 0, p.width, p.height)
  c.fillStyle = '#FFFFFF'
  c.font = `800 ${3.05 * s}px InterHC, Inter, Arial, sans-serif`
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  c.fillText('FARBA', p.width / 2, 7.4 * s)
  const map = new THREE.CanvasTexture(p)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 16
  const g = new THREE.Group()
  const farba = new THREE.MeshStandardMaterial({ map, roughness: 0.92, envMapIntensity: 0.35, side: THREE.BackSide })
  const folia = new THREE.MeshPhysicalMaterial({ color: '#6B7681', roughness: 0.24, clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 1.2, side: THREE.FrontSide })
  for (const m of [farba, folia]) {
    const x = new THREE.Mesh(geo, m)
    x.frustumCulled = false
    x.castShadow = true
    g.add(x)
  }
  g.visible = false
  d.g.add(g)
  d.poZeruj.push(() => (g.visible = false))
  DWIE.set(d, (q = { g, geo }))
  return q
}
type Barw = NonNullable<Parameters<Drukarka['barwiaca']>[0]>
/** nawlekanie bez fałd; przy podniesionej głowicy folia napina się na przedniej listwie i przechodzi przed nią (jak w BrakTasmy200) */
const gladko = (d: Drukarka, f: () => void) => {
  d.barwiaca = (q) => {
    const o: Barw = q ?? {}
    const kat = o.kat ?? 0
    const TO = torKalki(o.rz ?? 3.5, o.rn ?? 1.62, kat, d.wersja)
    const y = 13.9 + 9.9 * Math.sin(kat)
    let s0 = TO.druk + 1.5
    while (s0 < TO.L && TO.p(s0)[1] < y) s0 += 0.1
    const w = 0.62 * k(kat, 0.02, 0.2, lin)
    const zw = o.zwis
    Object.getPrototypeOf(d).barwiaca.call(d, { ...o, zm: 0, zwis: w > 0.003 || zw ? (x: number, s: number) => (zw ? zw(x, s) : 0) - w * Math.exp(-(((s - s0) / 1.9) ** 2)) : undefined })
  }
  f()
  delete (d as { barwiaca?: unknown }).barwiaca
}
/** pkt = tor taśmy [z, y], fi = obrót wokół jej osi podłużnej (0 = farba na zewnątrz rolki) */
const obieStrony = (d: Drukarka, s0: number, s1: number, pkt: (s: number) => Pkt, fi: (s: number) => number) => {
  const { g, geo } = dwieStrony(d)
  g.visible = true
  const [P, U] = [geo.attributes.position as THREE.BufferAttribute, geo.attributes.uv as THREE.BufferAttribute]
  const xs = KAL_X + KAL_SZER / 2
  for (let i = 0; i <= N1; i++) {
    const s = lerp(s0, s1, i / N1)
    const [z, y] = pkt(s)
    const [za, ya] = pkt(s - 0.05)
    const [zb, yb] = pkt(s + 0.05)
    const l = Math.hypot(zb - za, yb - ya) || 1
    const [ny, nz] = [(zb - za) / l, -(yb - ya) / l]
    const f = fi(s)
    for (let j = 0; j <= N2; j++) {
      const m = i * (N2 + 1) + j
      const w = (j / N2 - 0.5) * KAL_SZER
      P.setXYZ(m, xs + w * Math.cos(f), y + ny * w * Math.sin(f), z + nz * w * Math.sin(f))
      // od strony farby oś x biegnie w lewo, dlatego napis jest odwrócony w poziomie
      U.setXY(m, 1 - j / N2, 1 - (s - F_OD) / (F_DO - F_OD))
    }
  }
  P.needsUpdate = U.needsUpdate = true
  geo.computeVertexNormals()
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const Z230 = H.w === 'ZT230'
  const { GUZ } = H
  const [s2, s4, s5, s7, s8] = [2, 4, 5, 7, 8].map((n) => B.S(n))
  const MOC = s8 + 0.5
  const stan = (d: Drukarka) => {
    panel(d, GOTOWA)
    if (Z230) d.lcd(RDY)
  }
  const naKadr = (P: V3[]) => (c: Kadr) => P.map((p) => naEkran(c, p))

  // ═════ 1. Druk schodzi ze słowa, wszystkie etykiety są czyste; PUSTE ═════
  const wsz = T(1, 'wszystkie')
  const pus = T(1, 'puste')
  const A2 = s2 - 0.36
  const ZOL = wsz - 0.02
  const p1 = (t: number) => 9 + 9.5 * t
  const k1: Kl[] = [
    { t: 0, az: -17, el: 7, d: 118, cel: [0, 21.4, 0], fov: 28 },
    { t: 1.75, az: -10, el: 7, d: 112, cel: [0, 21.4, 0], fov: 28 },
    { t: 2.6, az: -4, el: 40, d: 54, cel: [1.9, 6.4, 27], fov: 28 },
    { t: ZOL + 0.1, az: 2, el: 44, d: 48, cel: [1.9, 4.6, 30], fov: 28 },
    { t: pus - 0.06, az: 8, el: 8, d: 107, cel: [0, 21.6, 0], fov: 28 },
    { t: A2 + 0.6, az: 11, el: 8, d: 103, cel: [0, 21.6, 0], fov: 28 },
  ]
  const w1 = kontur({ tx: H.w, ref: lot(0.8, k1, { dryf: 0 }), gora: GORA200, szer: 0.64 })
  const w1b = kontur({ tx: 'PUSTE', ref: lot(pus + 0.3, k1, { dryf: 0 }), gora: GORA200, szer: 0.66 })
  const poza1 = (zol: boolean): Poza => (d, t) => {
    const c = lot(t, k1)
    stan(d)
    pas(d, p1(t))
    w1(d, c, { kr: 1 - k(t, 1.84, 1.98), pel: [k(t, 0.8, 1.5, IOQ), 1], kol: TUSZ, sr: PAPIER })
    w1b(d, c, { kr: k(t, pus - 0.1, pus + 0.04), pel: [0, 0], kol: TUSZ, sr: PAPIER })
    return { kadr: c, ust: zol ? zalane(ZOLTE, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: 0, doo: ZOL + 0.5, poza: poza1(false) })
  B.ujecie({ od: ZOL, doo: A2 + KON, krag: { p: [1.9, 1.2, 32], dl: 0.42 }, poza: poza1(true) })
  B.dz('druk', 0, 0.42, { dl: A2 })
  B.dz('oderwij', 0.86, 0.5)
  B.dz('szum', 2.1, 0.45)
  B.dz('uderzenie', ZOL + 0.12, 1)
  B.dz('szum', pus - 0.4, 0.45)
  B.dz('uderzenie', pus, 0.8)

  // ═════ 2. Test bez komputera: włączenie z przyciskiem CANCEL ═════
  const bez = T(2, 'bez')
  const PA = T(2, 'wyłącz') - 0.42
  const WYL = T(2, 'wyłącz') + 0.16
  const HOLD = T(2, 'przytrzymaj') + 0.44
  const WL = T(2, 'włącz') + 0.06
  const PUSC = WL + 2.16
  const PB = PUSC + 0.74
  const MONA = 0.3
  zmiana(B, A2, (c, t) => naKadr(rogi(p1(t), 1))(c), poza1(true))
  const k2: Kl[] = [
    { t: A2, az: 12, el: 9, d: 146, cel: [-24, 21.6, 0], fov: 26 },
    { t: bez, az: 6, el: 8, d: 136, cel: [-22, 21.6, 0], fov: 26 },
    { t: PA + 0.5, az: -4, el: 7, d: 112, cel: [-6, 21.6, 4], fov: 26 },
  ]
  const poza2: Poza = (d, t) => {
    const c = lot(t, k2)
    stan(d)
    pas(d, 0.4)
    const w = k(t, bez - 0.04, PA - 0.02, IN)
    if (w < 0.99) d.op.pokazMonitor([-46 - 92 * w, 0, -4], MONA, { warstwy: [warstwa(Z230 ? 'druk-zt230' : 'druk-zt220', DRUK)] })
    return { kadr: c, ust: jasno({ ...cien(c), cienCel: [-20, 12, 0], cienR: 60 }) }
  }
  B.ujecie({ od: A2 + ROS, doo: PA + 0.6, sc: odslon(A2), poza: poza2 })
  B.napis('test bez komputera', T(2, 'test') - 0.04, PA + 0.1)
  B.dz('szum', bez + 0.2, 0.6)
  const n2 = B.U.length
  const { poza: panelu } = startPrzyciskiem(B, { a: PA, b: PB, wyl: WYL, hold: HOLD, wl: WL, pusc: PUSC, guz: [2], krag: { p: GUZ(2), dl: 0.42 } })
  // ze szczeliny dalej wystaje pusta etykieta, ta sama co w sąsiednich scenach
  for (const u of B.U.slice(n2)) {
    const p0 = u.poza
    u.poza = (d, t) => {
      pas(d, 0.4)
      return p0(d, t)
    }
  }
  B.napis('wyłącz', WYL - 0.16, HOLD - 0.3, { x: 480 })
  B.napis('przytrzymaj CANCEL', HOLD - 0.4, WL - 0.16, { x: 1440, rozm: 54 })
  B.napis('włącz', WL - 0.08, T(2, 'puść') - 0.06, { x: 480 })
  // na panelu ZT230 diody są przy samej górze kadru: podpis stoi w lewej połowie i wskazuje pierwszą diodę
  if (Z230) B.podpis('puść, gdy zgaśnie', H.LED(0), T(2, 'puść') - 0.02, PUSC + 0.4, -560, 40, { poza: panelu })
  else B.napis('puść, gdy zgaśnie', T(2, 'puść') - 0.02, PUSC + 0.4, { x: 1440, rozm: 54 })
  B.dz('uderzenie', PA + 0.06, 0.4)
  B.dz('lampka', WL + 2, 0.8)
  B.dz('klik', PUSC, 0.8)

  // ═════ 3. Etykieta pełna tekstu: SPRAWNA. Błąd w sterowniku albo w projekcie ═════
  const O3 = PB - 0.12
  const teks = T(3, 'tekstu')
  const jes = T(3, 'jest')
  const spr = T(3, 'sprawna')
  const A3 = T(3, 'szukaj') - 0.28
  const ste = T(3, 'sterowniku')
  const pro = T(3, 'projekcie')
  const A4 = s4 - 0.4
  const p3 = (t: number) => 2 * SKOK * k(t, O3 + 0.16, teks + 0.34, Easing.inOut(Easing.quad))
  const k3: Kl[] = [
    { t: O3 - 0.1, az: -14, el: 12, d: 66, cel: [0, 14, 14], fov: 28 },
    { t: O3 + 0.9, az: -2, el: 38, d: 35, cel: [1.9, 9.8, 22], fov: 28 },
    { t: teks + 0.36, az: 3, el: 40, d: 31, cel: [1.9, 10, 22.4], fov: 28 },
    { t: jes + 0.02, az: -2, el: 7, d: 108, cel: [0, 21.6, 0], fov: 28 },
    { t: A3 + 0.4, az: -6, el: 7, d: 104, cel: [0, 21.6, 0], fov: 28 },
  ]
  const w3 = kontur({ tx: 'SPRAWNA', ref: lot(spr + 0.2, k3, { dryf: 0 }), gora: GORA200, szer: 0.74 })
  const poza3: Poza = (d, t) => {
    const c = lot(t, k3)
    stan(d)
    const p = p3(t)
    pas(d, p, 'ustaw', p + GLOW * (1 - k(p, 0, 1.4, lin)))
    w3(d, c, { kr: k(t, jes - 0.1, jes + 0.02), pel: [0, k(t, spr - 0.02, spr + 0.36, IO)], kol: TUSZ, sr: PAPIER })
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: O3, doo: A3 + KON, krag: { p: GUZ(2), dl: 0.42 }, poza: poza3 })
  B.napis('etykieta pełna tekstu', T(3, 'pełna') - 0.06, T(3, 'drukarka') + 0.02)
  B.dz('uderzenie', O3 + 0.06, 0.4)
  B.dz('druk', O3 + 0.16, 0.5, { dl: teks + 0.2 - O3 })
  B.dz('szum', jes - 0.3, 0.4)
  B.dz('druk', spr - 0.02, 0.55, { dl: 0.36 })
  B.dz('uderzenie', spr + 0.36, 0.7)

  // komputer: okno sterownika, obok projekt etykiety z pustymi polami
  zmiana(B, A3, (c, t) => naKadr(rogi(p3(t), 0))(c), poza3)
  const MON: V3 = [-120, 0, -4]
  const M = monitorOkien(MON, 0)
  const kM: Kl[] = [
    M.kam(A3, 900, 70, { az: 9 }),
    M.kam(ste + 0.3, 800, 50, { az: 3 }),
    M.kam(pro - 0.26, 800, 48, { az: 1 }),
    M.kam(pro + 0.4, 1330, 62, { az: -5 }),
    M.kam(A4 + 0.5, 1360, 60, { az: -7 }),
  ]
  const pozaM: Poza = (d, t) => {
    d.obudowa(false)
    tylkoPustka(d)
    d.op.pokazMonitor(MON, 0, { warstwy: [warstwa(Z230 ? 'druk-zt230' : 'druk-zt220', DRUK)] })
    const c = lot(t, kM, { dryf: 0.4 })
    return { kadr: c, ust: jasno({ ...cien(c), cienCel: [-120, 20, 0], klucz: [-102, 46, 38] }) }
  }
  B.ujecie({ od: A3 + ROS, doo: A4 + KON, sc: odslon(A3), poza: pozaM })
  B.napis('sterownik', ste - 0.04, pro - 0.24)
  B.N.push({ od: ste + 0.06, doo: pro - 0.12, poza: pozaM, el: (t, c) => <Obwod t={t} od={ste + 0.06} doo={pro - 0.12} kadr={c} P={M.rogi(DRUK, [560, 338, 1370, 494])} kol={ZOLTE} ods={8} /> })
  const KARTA = { x: 1020, y: 330, w: 820, h: (820 * SKOK) / SZER }
  const karta = (t: number) => 1000 * (1 - k(t, pro - 0.2, pro + 0.26, OUT))
  const etyk = T(3, 'etykiety')
  B.N.push({
    od: pro - 0.2,
    doo: A4 + ROS,
    poza: pozaM,
    el: (t) => {
      const { x, y, w, h } = KARTA
      const m = (0.2 * w) / SZER
      const r = (i: number) => k(t, pro + 0.1 + i * 0.1, pro + 0.5 + i * 0.1, IO)
      const pole = { fill: 'none', stroke: TUSZ, strokeWidth: 6, pathLength: 1 }
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          <g transform={`translate(${(x + karta(t)).toFixed(1)} ${y})`}>
            <rect x={-8} y={14} width={w + 16} height={h + 6} rx={20} fill="rgba(19,32,43,.16)" />
            <rect width={w} height={h} fill={PODKLAD} />
            <rect x={m} y={m} width={w - 2 * m} height={h - 2 * m} rx={14} fill={PAPIER} />
            <g fontFamily={FONT} fontWeight={800}>
              <text x={52} y={128} fontSize={86} letterSpacing={3} fill="none" stroke={TUSZ} strokeWidth={5} strokeOpacity={r(0)}>TEKST</text>
            </g>
            <rect x={52} y={166} width={330} height={40} rx={8} {...pole} strokeDasharray={`${r(1)} 1.2`} />
            <rect x={52} y={236} width={w - 104} height={132} rx={8} {...pole} strokeDasharray={`${r(2)} 1.2`} />
            <rect x={w - 262} y={56} width={210} height={150} rx={8} {...pole} strokeDasharray={`${r(3)} 1.2`} />
          </g>
        </svg>
      )
    },
  })
  B.napis('projekt etykiety', pro - 0.02, A4 + 0.02, { x: 1430, y: 212 })
  B.dz('klik', ste + 0.08, 0.8)
  B.dz('wysun', pro - 0.04, 0.7)
  for (let i = 0; i < 4; i++) B.dz('klik', pro + 0.3 + i * 0.1, 0.35)
  B.dz('klik', etyk + 0.2, 0.3)

  // ═════ 4. Test też pusty; pokrywa w górę: na trzpieniach brakuje taśmy; próba paznokciem ═════
  zmiana(B, A4, () => { const { x, y, w, h } = KARTA; return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }, pozaM)
  const pu4 = T(4, 'pusty')
  const spd = T(4, 'sprawdź')
  const tas4 = T(4, 'taśmy')
  const JA = spd - 0.12 // światło wraca
  const OTW = spd + 0.1
  const A4c = T(4, 'szybko') - 0.34
  const p4 = (t: number) => 2 * SKOK * k(t, s4 + 0.1, pu4 + 0.3, Easing.inOut(Easing.quad))
  const k4: Kl[] = [
    { t: A4, az: -8, el: 34, d: 42, cel: [1.9, 9.6, 21], fov: 28 },
    { t: pu4 + 0.2, az: 0, el: 40, d: 32, cel: [1.9, 9.8, 22.4], fov: 28 },
    { t: OTW + 0.5, az: 36, el: 12, d: 112, cel: [0, 23, 0], fov: 28 },
    { t: tas4 - 0.1, az: 45, el: 13, d: 56, cel: [3.2, 18.4, 8], fov: 28 },
    { t: A4c + 0.4, az: 48, el: 13, d: 51, cel: [3.2, 18.2, 8.4], fov: 28 },
  ]
  const poza4 = (zol: boolean): Poza => (d, t) => {
    const c = lot(t, k4)
    stan(d)
    d.otworz(k(t, OTW, OTW + 0.6, IOQ) + 0.012 * drga(t, OTW + 0.6, 5, 7))
    pas(d, p4(t))
    return { kadr: c, ust: zol ? zalane(ZOLTE, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: A4 + ROS, doo: JA + 0.5, sc: odslon(A4), poza: poza4(true) })
  B.ujecie({ od: JA, doo: A4c + KON, krag: { p: [ET_X + SZER, 9.4, 21], dl: 0.42 }, poza: poza4(false) })
  B.napis('test też pusty', T(4, 'też') - 0.06, JA + 0.02)
  B.N.push({ od: tas4 - 0.16, doo: A4c + ROS, poza: poza4(false), el: (t, c) => <BrakTasmy c={c} w={H.w} rys={k(t, tas4 - 0.16, tas4 + 0.34, IO)} biel={k(t, tas4 + 0.1, tas4 + 0.4)} kr={1} /> })
  B.podpis('taśma barwiąca', [8, 24.4, 5], tas4 + 0.1, A4c + 0.02, 250, -170, { poza: poza4(false) })
  B.dz('druk', s4 + 0.1, 0.5, { dl: pu4 + 0.1 - s4 })
  B.dz('uderzenie', JA + 0.08, 0.5)
  B.dz('pokrywa', OTW + 0.16, 0.8)
  B.dz('marszcz', tas4 - 0.06, 0.5)
  B.dz('klik', tas4 + 0.36, 0.6)

  // 4b–5a. jedna etykieta: rysa, kreska ciemnieje
  zmiana(B, A4c, (c, t) => naKadr(rogi(p4(t), 0))(c), poza4(false))
  const RY = [T(4, 'zarysuj') + 0.04, T(4, 'jedną') + 0.28]
  const cie = T(5, 'ciemna')
  const ter = T(5, 'termiczna')
  const A5 = T(5, 'drukuje') - 0.34
  const kE: Kl[] = [
    { t: A4c, az: 26, el: 44, d: 25, cel: [0, Y, 0], fov: 30 },
    { t: RY[0], az: 16, el: 54, d: 18.5, cel: [0, Y, 0], fov: 30 },
    { t: RY[1] + 0.4, az: 6, el: 62, d: 15.2, cel: [0, Y, 0], fov: 30 },
    { t: cie + 0.4, az: -2, el: 60, d: 13.4, cel: [0, Y, 0], fov: 30 },
    { t: A5 + 0.4, az: -12, el: 52, d: 16.4, cel: [0, Y, 0], fov: 30 },
  ]
  const pE = sama(kE)
  B.ujecie({ od: A4c + ROS, doo: A5 + KON, sc: odslon(A4c), poza: pE })
  B.N.push({ od: RY[0], doo: A5 + ROS, poza: pE, el: (t, c) => <Rysa c={c} ile={k(t, RY[0], RY[1], IOQ)} cie={k(t, cie - 0.14, cie + 0.3, IO)} /> })
  B.napis('zarysuj paznokciem', RY[0] - 0.1, s5 + 0.24)
  B.podpis('ciemna kreska', RYSA[46], cie + 0.06, T(5, 'to') + 0.02, 60, 300, { poza: pE })
  B.napis('etykieta termiczna', T(5, 'etykieta') + 0.02, A5 + 0.04)
  B.dz('marszcz', RY[0] + 0.12, 1)
  B.dz('druk', cie - 0.1, 0.5, { dl: 0.4 })
  B.dz('klik', cie + 0.3, 0.9)
  B.dz('klik', ter, 0.4)

  // 5b. drukuje bez taśmy: trzpienie puste, etykiety z drukiem
  zmiana(B, A5, naKadr(ROGI_SAMEJ), pE)
  const K6 = T(6, 'nie') - 0.3
  const p5 = (t: number) => 3 + 9 * Math.max(0, t - A5 - ROS)
  const k5: Kl[] = [
    { t: A5, az: 26, el: 17, d: 92, cel: [1.4, 16.4, 8], fov: 28 },
    { t: K6 + 0.5, az: 38, el: 15, d: 74, cel: [2, 15.4, 11], fov: 28 },
  ]
  const poza5: Poza = (d, t) => {
    const c = lot(t, k5)
    stan(d)
    d.otworz(1)
    pas(d, p5(t), 'druk')
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: A5 + ROS, doo: K6 + 0.5, sc: odslon(A5), poza: poza5 })
  B.napis('drukuje bez taśmy', T(5, 'drukuje') + 0.02, K6 - 0.02)
  B.dz('druk', A5 + ROS + ZJ, 0.45, { dl: K6 - A5 - ROS - ZJ })

  // ═════ 6. Nie ma kreski: taśma na trzpienie, farbą na zewnątrz rolki, do etykiety ═════
  const zal = T(6, 'załóż')
  const A6 = zal - 0.3
  const kF: Kl[] = [
    { t: K6, az: -22, el: 52, d: 18.4, cel: [0, Y, 0], fov: 30 },
    { t: A6 + 0.4, az: -8, el: 60, d: 14.4, cel: [0, Y, 0], fov: 30 },
  ]
  const pF = sama(kF)
  B.ujecie({ od: K6, doo: A6 + KON, krag: { p: [2.2, 5, 27], dl: 0.42 }, poza: pF })
  B.N.push({ od: K6 + 0.16, doo: A6 + ROS, poza: pF, el: (t, c) => <div style={{ opacity: k(t, K6 + 0.12, K6 + 0.24) * (1 - 0.86 * k(t, K6 + 0.26, K6 + 0.6, IO)) }}><Rysa c={c} ile={1} /></div> })
  B.podpis('nie ma kreski', RYSA[16], T(6, 'nie') - 0.06, A6 + 0.02, 40, 290, { poza: pF })
  B.dz('uderzenie', K6 + 0.06, 0.5)
  B.dz('klik', T(6, 'kreski'), 0.5)

  zmiana(B, A6, naKadr(ROGI_SAMEJ), pF)
  const far = T(6, 'farba')
  const zew = T(6, 'zewnątrz')
  const dot = T(6, 'dotykać')
  const O6 = far - 0.02 // sama taśma w pustej przestrzeni
  const O7 = s7 - 0.3
  const PODN = [zal - 0.06, zal + 0.2] // dźwignia i głowica w górę
  const pce = T(7, 'przeciągnij') - 0.3
  const KN = { rol: zal + 0.16, gil: zal + 0.3, sci: O6 - 0.1, pce, pod: T(7, 'pod') - 0.24, gora: T(7, 'głowicą') + 0.34, naw: T(7, 'nawiń') + 0.06, obr: T(7, 'gilzę') + 0.06, nap: T(7, 'gilzę') + 0.5, opu: T(7, 'opuść') + 0.1, zab: T(7, 'zablokuje') + 0.24 }
  const nawlecz = nawlekanie(KN, H.w)
  const k6: Kl[] = [
    { t: A6, az: 46, el: 15, d: 62, cel: [3, 18.6, 8], fov: 28 },
    { t: O6 + 0.4, az: 42, el: 14, d: 50, cel: [3.8, 19, 8], fov: 28 },
  ]
  const TIP = SKOK + GLOW // czysta etykieta przed listwą; druk zacznie się od następnej
  const poza6: Poza = (d, t) => {
    const c = lot(t, k6)
    stan(d)
    d.otworz(1)
    const o = k(t, PODN[0], PODN[1], IO)
    gladko(d, () => nawlecz(d, t))
    d.glowica.rotation.x = -NAW_KAT * o
    d.dzwignia.rotation.x = 1.35 * k(t, PODN[0] - 0.06, PODN[1] - 0.04, IO)
    pas(d, TIP)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: A6 + ROS, doo: O6 + 0.5, sc: odslon(A6), poza: poza6 })
  B.N.push({ od: A6 + ROS + 0.02, doo: KN.sci + 0.12, poza: poza6, el: (t, c) => (
    <div style={{ clipPath: `inset(0 0 ${Math.max(0, 1080 + PRZ - gorna(t, A6)).toFixed(1)}px 0)`, position: 'absolute', left: 0, top: 0, width: 1920, height: 1080 }}>
      <BrakTasmy c={c} w={H.w} kat={NAW_KAT * k(t, PODN[0], PODN[1], IO)} rys={1} pas={1 - k(t, PODN[0] - 0.1, PODN[0] + 0.1)} biel={1 - k(t, KN.rol - 0.24, KN.rol)} kr={1 - k(t, KN.sci - 0.1, KN.sci + 0.1)} />
    </div>
  ) })
  B.napis('załóż taśmę', zal + 0.02, O6 + 0.02)
  B.dz('dzwignia', PODN[1], 0.8)
  B.dz('nasun', KN.rol + 0.24, 0.6)
  B.dz('nasun', KN.gil + 0.24, 0.6)
  B.dz('uderzenie', KN.sci + 0.1, 0.8)

  // 6b. wstęga odwraca się farbą do widza, kamera obchodzi rolkę, farba schodzi na etykietę
  const ODW = [far + 0.2, zew + 0.12]
  const OBCH = [T(6, 'rolki') + 0.02, dot + 0.38]
  const SPAD = OBCH[0] + 0.5 // taśma zeszła z tyłu rolki na swój tor
  const STYK = T(6, 'etykiety') + 0.02
  const TK = torKalki(3.5, 1.62, 0) // sama taśma, bez listwy głowicy: gładki tor
  const obch = (t: number) => k(t, OBCH[0], OBCH[1], IO)
  const cz6 = (t: number) => (t < STYK ? lerp(-34, GLOW, k(t, OBCH[0] + 0.34, STYK, Easing.out(Easing.quad))) : GLOW + 6.4 * (t - STYK))
  const kT: Kl[] = [
    { t: O6 - 0.1, az: 206, el: 3, d: 50, cel: [2.15, 18, 1.6], fov: 28 },
    { t: OBCH[0], az: 190, el: 2, d: 46, cel: [2.15, 17.4, 1.6], fov: 28 },
    { t: OBCH[1], az: 62, el: 9, d: 46, cel: [2.2, 18.4, 11], fov: 28 },
    { t: O7 + 0.5, az: 46, el: 12, d: 50, cel: [2.4, 18.6, 11], fov: 28 },
  ]
  const wisi = (s: number): Pkt => (s < 0 ? [TRZ_T[0] - 3.54 * Math.cos(s / 3.5), TRZ_T[1] - 3.54 * Math.sin(s / 3.5)] : [TRZ_T[0] - 3.54 + 0.16 * Math.sin(s * 0.5), TRZ_T[1] - s])
  const prosto = (s: number): Pkt => {
    if (s > -11) return tor(s)
    const [a, b] = [tor(-11), tor(-10.5)]
    const n = (-11 - s) / 0.5
    return [a[0] - (b[0] - a[0]) * n, a[1] - (b[1] - a[1]) * n]
  }
  const poza6b: Poza = (d, t) => {
    const c = lot(t, kT)
    tylkoPustka(d)
    const u = k(t, OBCH[0], SPAD, IO)
    const [cz, ru] = [cz6(t), Math.max(0, 6.4 * (t - STYK))]
    d.barwiaca({ rz: 3.5, rn: 1.62, posuw: ru, folia: false })
    const odw = 1 - k(t, ODW[0], ODW[1], IO)
    const kon = lerp(13.4, TK.L + 1, k(t, OBCH[0] + 0.1, OBCH[1], IO))
    obieStrony(d, -6, kon, (s) => { const [a, b] = [wisi(s), TK.p(s)]; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)] }, (s) => Math.PI * odw * k(s, 0.7, 3.6) + 0.05 * Math.sin(s * 0.6 + t * 2) * (1 - u) * k(s, 0.7, 3.6))
    if (cz > -33) d.tasmy[1].ustaw(-46, Math.min(cz, GLOW), prosto, ET_X, cz, 'puste')
    if (cz > GLOW + 0.03) d.tasmy[2].ustaw(GLOW, cz, tor, ET_X, cz, 'druk')
    return { kadr: c, ust: jasno({ podloga: false, cienR: 22, cienCel: [2, 16, 6], klucz: lerp3([-16, 44, -40], PR, obch(t)) }) }
  }
  B.ujecie({ od: O6, doo: O7 + 0.5, krag: { p: [KAL_X + KAL_SZER, TRZ_T[1], TRZ_T[0]], dl: 0.4 }, poza: poza6b })
  B.napis('farba na zewnątrz', zew - 0.06, dot - 0.12)
  B.napis('farba dotyka etykiety', dot + 0.02, O7 + 0.02)
  B.dz('uderzenie', O6 + 0.06, 0.4)
  B.dz('marszcz', ODW[0] + 0.24, 0.9)
  B.dz('klik', ODW[1], 0.8)
  B.dz('szum', OBCH[0] + 0.3, 0.5)
  B.dz('uderzenie', STYK, 0.6)
  B.dz('druk', STYK, 0.5, { dl: O7 - STYK })

  // ═════ 7–8. Nawlekanie, dźwignia, pokrywa; tekst na etykiecie; GOTOWE ═════
  const ZAM = KN.zab + 0.3 // pokrywa w dół
  const DR = ZAM + 0.66 // druk
  const got = T(8, 'gotowe')
  const YE = T(9, 'dalej') - 0.04
  const A9 = T(9, 'głowica') - 0.42
  const k7: Kl[] = [
    { t: O7, az: 46, el: 12, d: 50, cel: [2.4, 18.6, 11], fov: 28 },
    { t: KN.pod + 0.14, az: 58, el: 8, d: 36, cel: [2.6, 15.8, 11], fov: 28 },
    { t: KN.naw + 0.3, az: 30, el: 13, d: 31, cel: [2.2, 19.2, 13.2], fov: 28 },
    { t: KN.opu - 0.1, az: 38, el: 11, d: 30, cel: [2.4, 18.8, 14], fov: 28 },
    { t: KN.zab - 0.05, az: 54, el: 9, d: 40, cel: [3.4, 16.2, 13], fov: 28 },
    { t: KN.zab + 0.25, az: 52, el: 9, d: 43, cel: [3.2, 16.4, 12.6], fov: 28 },
    { t: ZAM + 0.5, az: 34, el: 14, d: 100, cel: [0, 21, 2], fov: 28 },
    { t: DR + 0.5, az: 8, el: 34, d: 46, cel: [1.9, 8.8, 21.6], fov: 28 },
    { t: MOC + 0.3, az: 2, el: 40, d: 34, cel: [1.9, 7.6, 23.6], fov: 28 },
    { t: got - 0.36, az: 0, el: 7, d: 109, cel: [0, 21.6, 0], fov: 28 },
    { t: A9 + 0.6, az: -5, el: 7, d: 104, cel: [0, 21.6, 0], fov: 28 },
  ]
  const w8 = kontur({ tx: 'GOTOWE', ref: lot(got, k7, { dryf: 0 }), gora: GORA200, szer: 0.7 })
  const pr = (t: number) => 9.5 * Math.max(0, t - DR)
  const poza7 = (kol: null | 'ziel' | 'zol'): Poza => (d, t) => {
    const c = lot(t, k7)
    stan(d)
    d.otworz(1 - k(t, ZAM, ZAM + 0.5, IOQ))
    gladko(d, () => nawlecz(d, t))
    pas(d, TIP + pr(t), kol === 'zol' ? 'puste' : 'druk', pr(t) + GLOW)
    if (kol === 'ziel') w8(d, c, { kr: k(t, got - 0.44, got - 0.3), pel: [k(t, YE - 0.34, YE + 0.06, IO), k(t, got - 0.02, got + 0.3, IO)], kol: '#FFFFFF' })
    // przy nawlekaniu światło stoi z boku, żeby folia była czarna, a nie lśniła na biało
    const bok = k(t, pce, KN.pod, IO) * (1 - k(t, KN.naw, KN.nap, IO))
    return { kadr: c, ust: kol ? zalane(kol === 'ziel' ? ZIEL : ZOLTE, cien(c)) : jasno({ ...cien(c), klucz: lerp3(PR, [56, 40, 20], bok) }) }
  }
  B.ujecie({ od: O7, doo: MOC + 0.5, krag: { p: [KAL_X + KAL_SZER, TRZ_T[1], TRZ_T[0]], dl: 0.42 }, poza: poza7(null) })
  B.ujecie({ od: MOC, doo: YE + 0.5, krag: { p: [1.9, 7, 25], dl: 0.42 }, poza: poza7('ziel') })
  B.napis('pod głowicą', T(7, 'pod') - 0.08, KN.naw - 0.12)
  B.napis('na gilzę', KN.naw - 0.04, KN.opu - 0.1)
  B.napis('dźwignia w dół', KN.opu - 0.02, KN.zab - 0.12)
  B.napis('głowica zablokowana', KN.zab - 0.04, ZAM + 0.52)
  B.napis('tekst na etykiecie', T(8, 'tekst') - 0.02, got - 0.5)
  B.dz('uderzenie', O7 + 0.06, 0.4)
  B.dz('marszcz', pce + 0.2, 0.5)
  B.dz('wysun', KN.pod + 0.2, 0.5)
  B.dz('wysun', KN.naw + 0.16, 0.4)
  B.dz('pokretlo', KN.obr + 0.1, 0.5)
  B.dz('napiecie', KN.nap, 0.7)
  B.dz('dzwignia', KN.zab, 1)
  B.dz('uderzenie', KN.zab, 0.7)
  B.dz('pokrywa', ZAM + 0.36, 0.7)
  B.dz('druk', DR, 0.5, { dl: YE - DR })
  B.dz('uderzenie', MOC, 1)
  B.dz('lampka', MOC + 0.02, 0.8)
  B.dz('szum', got - 0.6, 0.4)
  B.dz('druk', got - 0.02, 0.55, { dl: 0.32 })
  B.dz('uderzenie', got + 0.3, 0.9)
  B.dz('oderwij', YE - 0.3, 0.4)

  // ═════ 9. Dalej pusto: głowica albo jej kabel; serwis ═════
  const gl9 = T(9, 'głowica')
  const kb9 = T(9, 'kabel')
  const zgl = T(9, 'zgłoś')
  B.ujecie({ od: YE, doo: A9 + KON, krag: { p: [1.9, 7, 25], dl: 0.42 }, poza: poza7('zol') })
  B.napis('dalej pusto', T(9, 'pusto') - 0.04, A9 + 0.16)
  zmiana(B, A9, (c, t) => naKadr(rogi(TIP + pr(t), 0))(c), poza7('zol'))
  const p9 = (t: number) => 5 + 7 * (t - A9)
  const st9 = (t: number): Stan => {
    const u = k(t, gl9 - 0.1, gl9 + 0.4, IO)
    return { poz: [DOM[0], DOM[1] + 3.4 * u, DOM[2] + 0.5 * u], rx: -0.3 * u, ry: 0.03 * u * Math.sin((t - gl9) * 1.6) }
  }
  const k9: Kl[] = [
    { t: A9, az: 34, el: 22, d: 48, cel: [1.4, 13.6, 13], fov: 28 },
    { t: gl9 + 0.5, az: 28, el: 18, d: 38, cel: [0.4, 14.6, 12], fov: 28 },
    { t: zgl + 0.4, az: 14, el: 16, d: 36, cel: [-0.2, 14.8, 11.6], fov: 28 },
  ]
  const poza9: Poza = (d, t) => {
    const c = lot(t, k9)
    tylkoPustka(d)
    const s = st9(t)
    const u = (s.poz[1] - DOM[1]) / 3.4
    d.tasmy[1].ustaw(-30, 14, (x) => (x > 0 ? JEZYK(x) : prosto(x)), ET_X, p9(t), 'puste')
    postaw(d, 0, s)
    kabel(d, 0, s, [[1.3, 13.7 + 3 * u, 11.8], [-1.2, 14.8 + 2.2 * u, 9], [-4.4, 16.2 + 1.2 * u, 6.2], [-8.6, 16.8 + 0.4 * u, 3.4], [-15, 17, 0]], { bok: [0, 0.34, 0.1] })
    return { kadr: c, ust: zalane(ZOLTE, { ...cien(c), podloga: false }) }
  }
  B.ujecie({ od: A9 + ROS, sc: odslon(A9), poza: poza9 })
  B.podpis('głowica', (t) => naGl(st9(t), [4.4, 0.3, 1.6]), gl9 + 0.06, zgl - 0.16, 300, 190, { poza: poza9 })
  B.podpis('kabel głowicy', (t) => [-4.6, 16.3 + (1.2 * (st9(t).poz[1] - DOM[1])) / 3.4 + 0.5, 6.1], kb9 - 0.04, zgl - 0.16, -400, 170, { poza: poza9 })
  B.napis('mogą być uszkodzone', T(9, 'mogą') - 0.02, zgl - 0.16)
  B.dz('lampka', YE, 0.7)
  B.dz('uderzenie', YE + 0.08, 0.8)
  B.dz('druk', A9 + ROS + ZJ, 0.35, { dl: zgl - A9 - ROS - ZJ })
  B.dz('dzwignia', gl9 + 0.3, 0.5)
  B.dz('klik', gl9 + 0.08, 0.5)
  B.dz('klik', kb9, 0.7)
  B.dz('klik', T(9, 'uszkodzone'), 0.4)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: DOM })
  return q
}

export const Zt220PusteEtykiety = utworzFilm('ZT220', film, ['druk-zt220'])
export const Zt230PusteEtykiety = utworzFilm('ZT230', film, ['druk-zt230'])
