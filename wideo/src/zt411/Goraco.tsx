import React from 'react'
import * as THREE from 'three'
import type { V3 } from '../hc100/silnik'
import { IO, OUT, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { IOQ, bieg, jasno, lot, type Kl } from '../zt231/Film'
import { LISTA_JAKOSC, WIERSZ, type StanEkranu } from './ekrany'
import { EKR, EKR_Z, ET_X, GL_OS, type Drukarka } from './model'
import { R_EK, R_LISTA, ZIEL, ZOLTE, cien, haslo, lotMenu, miesz, oknoSlowa, panel, samaGlowica, scenaKoncowa, utworzFilm, wBok, zalane, type Budowa, type Koniec, type St } from './Zestaw'

// „Head Over Temp” na ZT411 i ZT421 (port filmu ZT231): głowica jest za gorąca.
// Motyw: kadr jest termometrem. Ciepło stoi w nim poziomymi warstwami od błękitu po pomarańcz, podnosi się i opada.
// Gdy robi się goręcej, nowa scena wchodzi od dołu; gdy chłodniej, od góry.
// Zamiast kartonów i ściany z ZT231 (wymyślona sceneria) wolne miejsce wokół drukarki rysuje przerywana linia na podłodze:
// ciasno przy drukarce = cieplej, linia rozsuwa się strzałkami na boki = chłodniej.

const BLEKIT = '#BFDCEB'
const MROZ = '#8CBEDC'
const POMAR = '#EF8A1B'
/** obrys podstawy drukarki (cm; prawy brzeg ZT421 dalej o W) */
const OBR = { x0: -13.7, x1: 13.7, z0: -25.2, z1: 25.2 }

// ───────────────────────── własne dodatki do modelu ─────────────────────────

type Strzalka = { g: THREE.Group; trzon: THREE.Mesh; grot: THREE.Mesh }
type Dodane = { tlo: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; zar: THREE.ShaderMaterial; zarG: THREE.Group; strefa: THREE.Group; kreski: THREE.Mesh[]; strzalki: Strzalka[] }
const DODANE = new WeakMap<Drukarka, Dodane>()
const dodane = (d: Drukarka): Dodane => {
  const j = DODANE.get(d)
  if (j) return j
  // tło w warstwach: rysowane jako pierwsze, we współrzędnych kadru; cień na podłodze kładzie się na nim normalnie
  const tlo = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { uP: { value: [0, 0, 0, 0, 0] }, uK: { value: Array.from({ length: 6 }, () => new THREE.Color()) }, uL: { value: new THREE.Vector2(-1, 0) }, uLk: { value: new THREE.Color(TUSZ) } },
      vertexShader: 'varying float v; void main(){ v = position.y * .5 + .5; gl_Position = vec4(position.xy, .999, 1.); }',
      fragmentShader: `uniform float uP[5]; uniform vec3 uK[6]; uniform vec2 uL; uniform vec3 uLk; varying float v;
        void main(){ float p = fwidth(v); vec3 c = uK[0];
          for (int i = 0; i < 5; i++) c = mix(c, uK[i + 1], smoothstep(uP[i] - p * .5, uP[i] + p * .5, v));
          if (uL.y > 0.) c = mix(c, uLk, 1. - smoothstep(uL.y, uL.y + p, abs(v - uL.x)));
          gl_FragColor = vec4(c, 1.); }`,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    })
  )
  tlo.frustumCulled = false
  tlo.renderOrder = -100
  d.g.add(tlo)
  // temperatura brązowego paska grzejnego: te same warstwy, najgorętsza biegnie wzdłuż linii punktów.
  // Pasek leży w układzie głowicy tak jak w modelu (dwie ścianki: z 20,2 → 19,3 → 18,2), tuż pod nim.
  const zar = new THREE.ShaderMaterial({
    uniforms: { q: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float q; varying vec2 vU;
      void main(){ float h = q * 1.3 - abs(vU.y - .5) * 1.5; float p = fwidth(h) + .004;
        vec3 c = vec3(.19, .026, .008);
        c = mix(c, vec3(.5, .05, .012), smoothstep(.38 - p, .38 + p, h));
        c = mix(c, vec3(.86, .2, .014), smoothstep(.62 - p, .62 + p, h));
        c = mix(c, vec3(1., .54, .04), smoothstep(.9 - p, .9 + p, h));
        gl_FragColor = vec4(c, smoothstep(.14 - p, .14 + p, h)); }`,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  })
  const zarG = new THREE.Group()
  zarG.position.set(0, -GL_OS[1], -GL_OS[0])
  for (const [z0, y0, z1, y1, v0, v1] of [[20.2, 17.0, 19.3, 16.9, 0, 0.5], [19.3, 16.9, 18.2, 17.02, 0.5, 1]]) {
    const g = new THREE.BufferGeometry()
    const e = 0.03
    const xa = -2.1
    const xb = 10.3 + d.W
    g.setAttribute('position', new THREE.Float32BufferAttribute([xa, y0 - e, z0, xb, y0 - e, z0, xa, y1 - e, z1, xb, y1 - e, z1], 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, v0, 1, v0, 0, v1, 1, v1], 2))
    g.setIndex([0, 2, 1, 1, 2, 3])
    const m = new THREE.Mesh(g, zar)
    m.renderOrder = 3
    zarG.add(m)
  }
  d.glowica.add(zarG)
  // schemat na podłodze: przerywany obrys wolnego miejsca i cztery strzałki
  const mat = new THREE.MeshBasicMaterial({ color: TUSZ, toneMapped: false })
  const strefa = new THREE.Group()
  const kreski = Array.from({ length: 90 }, () => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.04, 1), mat)
    strefa.add(m)
    return m
  })
  const grotK = new THREE.Shape([new THREE.Vector2(-2, 0), new THREE.Vector2(2, 0), new THREE.Vector2(0, 3.2)])
  const strzalki = [0, 1, 2, 3].map(() => {
    const g = new THREE.Group()
    const trzon = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.04, 1), mat)
    const grot = new THREE.Mesh(new THREE.ShapeGeometry(grotK), new THREE.MeshBasicMaterial({ color: TUSZ, toneMapped: false, side: THREE.DoubleSide }))
    grot.rotation.x = Math.PI / 2
    g.add(trzon, grot)
    strefa.add(g)
    return { g, trzon, grot }
  })
  d.g.add(strefa)
  const n: Dodane = { tlo, zar, zarG, strefa, kreski, strzalki }
  const zeruj = () => {
    tlo.visible = zarG.visible = strefa.visible = false
    tlo.material.uniforms.uL.value.set(-1, 0)
    for (const t of d.tasmy) t.gestosc()
  }
  zeruj()
  d.poZeruj.push(zeruj)
  DODANE.set(d, n)
  return n
}

/** warstwy ciepła: h = poziom (0 = cały kadr zimny, 1 = cały żółty), pom = jak wysoko sięga najgorętsza, szer = grubość przejścia */
const cieplo = (d: Drukarka, h: number, o: { pom?: number; zim?: string; gor?: string; szer?: number; linia?: number } = {}) => {
  const { pom = 0, zim = BLEKIT, gor = ZOLTE, szer = 0.4, linia = 0 } = o
  const { tlo } = dodane(d)
  tlo.visible = true
  const u = tlo.material.uniforms
  const g = h * (1 + szer)
  u.uP.value = [pom, g - szer, g - (szer * 2) / 3, g - szer / 3, g].map((x) => (x <= 0 ? -1 : x))
  ;[POMAR, gor, miesz(gor, '#FFFFFF', 0.28), miesz(gor, '#FFFFFF', 0.56), miesz(zim, miesz(gor, '#FFFFFF', 0.76), 0.72), zim].forEach((c, i) => u.uK.value[i].set(c))
  u.uL.value.set(h, linia)
}
/** jak gorący jest pasek grzejny (0..1) */
const pasek = (d: Drukarka, q: number) => {
  const { zar, zarG } = dodane(d)
  zarG.visible = q > 0.05
  zar.uniforms.q.value = q
}
/**
 * Wolne miejsce wokół drukarki na podłodze: m = odstęp obrysu od podstawy (cm), ile = jaka część obrysu jest narysowana
 * (rysuje się od środka przodu w obie strony), s = długość strzałek (0 = brak).
 */
const strefa = (d: Drukarka, m: number, ile: number, s: number) => {
  const { strefa: g, kreski, strzalki } = dodane(d)
  g.visible = ile > 0.002 || s > 0.02
  if (!g.visible) return
  g.position.y = -d.g.position.y
  const x0 = OBR.x0 - m
  const x1 = OBR.x1 + d.W + m
  const z0 = OBR.z0 - m
  const z1 = OBR.z1 + m
  const xs = (x0 + x1) / 2
  // obwód od środka przodu: prawa połowa przodu, prawy bok, tył, lewy bok, lewa połowa przodu
  const bok: [number, number, number, number][] = [
    [xs, z1, x1, z1],
    [x1, z1, x1, z0],
    [x1, z0, x0, z0],
    [x0, z0, x0, z1],
    [x0, z1, xs, z1],
  ]
  const dl = bok.map(([a, b, c, e]) => Math.hypot(c - a, e - b))
  const P = dl.reduce((a, b) => a + b, 0)
  const OKR = 4.2
  let n = 0
  let s0 = 0
  bok.forEach(([a, b, c, e], i) => {
    const ile_ = Math.max(1, Math.round(dl[i] / OKR))
    const kr = dl[i] / ile_
    for (let j = 0; j < ile_ && n < kreski.length; j++) {
      // odległość od środka przodu po obwodzie, w obie strony (lewa połowa liczy się od końca)
      const sr = s0 + (j + 0.5) * kr
      const odl = Math.min(sr, P - sr)
      const widac = odl < (ile * P) / 2
      const q = kreski[n++]
      q.visible = widac
      if (!widac) continue
      const f = (j + 0.5) / ile_
      const dlK = kr * 0.58
      q.position.set(lerp(a, c, f), 0.03, lerp(b, e, f))
      const poziomo = Math.abs(c - a) > Math.abs(e - b)
      q.scale.set(poziomo ? dlK : 0.55, 1, poziomo ? 0.55 : dlK)
    }
    s0 += dl[i]
  })
  for (; n < kreski.length; n++) kreski[n].visible = false
  // strzałki: od podstawy na zewnątrz, na środku każdego boku
  const cz = (OBR.z0 + OBR.z1) / 2
  const ST: [number, number, number][] = [
    [xs, OBR.z1, 0],
    [OBR.x1 + d.W, cz, Math.PI / 2],
    [xs, OBR.z0, Math.PI],
    [OBR.x0, cz, -Math.PI / 2],
  ]
  strzalki.forEach(({ g: a, trzon, grot }, i) => {
    const L = Math.max(0, (m - 1.2) * s)
    a.visible = L > 0.4
    if (!a.visible) return
    const [x, z, kat] = ST[i]
    a.position.set(x, 0.035, z)
    a.rotation.y = kat
    const tr = Math.max(0.01, L - 3.2)
    trzon.scale.set(1, 1, tr)
    trzon.position.set(0, 0, 0.8 + tr / 2)
    grot.position.set(0, 0, 0.8 + tr)
  })
}

// ───────────────────────── przejścia i nakładki ─────────────────────────

/** robi się goręcej: scena wchodzi od dołu; chłodniej: od góry */
const wGore = (a: number, dl = 0.42) => (t: number) => {
  const x = k(t, a, a + dl, IOQ)
  return x >= 1 ? null : x * 1080 < 1 ? 'M0 0Z' : `M0 ${(1080 * (1 - x)).toFixed(1)}H1920V1080H0Z`
}
const wDol = (a: number, dl = 0.42) => (t: number) => {
  const x = k(t, a, a + dl, IOQ)
  return x >= 1 ? null : x * 1080 < 1 ? 'M0 0Z' : `M0 0H1920V${(1080 * x).toFixed(1)}H0Z`
}
/** znak obok płytki napisu: trójkąt ostrzeżenia, pauza albo „nic pod spodem” (drukarka na stosie, przekreślona); x = środek znaku */
const Znaczek: React.FC<{ t: number; od: number; doo: number; x: number; r: 'uwaga' | 'pauza' | 'pod' }> = ({ t, od, doo, x, r }) => {
  const s = k(t, od, od + 0.2, OUT) * (1 + 0.1 * drga(t, od + 0.12, 5, 7))
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, doo - 0.12, doo) }}>
      <g transform={`translate(${x} 124) scale(${s})`}>
        {r === 'uwaga' ? (
          <>
            <path d="M0 -50L58 46H-58Z" fill={TUSZ} stroke={TUSZ} strokeWidth={14} strokeLinejoin="round" />
            <path d="M0 -22V14M0 30V31" stroke={ZOLTE} strokeWidth={13} strokeLinecap="round" />
          </>
        ) : r === 'pod' ? (
          <>
            <rect x={-56} y={-56} width={112} height={112} rx={22} fill={TUSZ} />
            <rect x={-26} y={-34} width={52} height={36} rx={5} fill="#FFFFFF" />
            {[12, 22, 32].map((y) => (
              <rect key={y} x={-34} y={y} width={68} height={6} rx={2} fill="#FFFFFF" />
            ))}
            <path d="M-40 40L40 -40" stroke="#E5241B" strokeWidth={11} strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle r={52} fill={TUSZ} />
            <path d="M-15 -21V21M15 -21V21" stroke="#FFFFFF" strokeWidth={14} strokeLinecap="round" />
          </>
        )}
      </g>
    </svg>
  )
}

const ALERT: StanEkranu = { e: 'alert', tyt: 'Head Over Temp', l: ['Printhead is too hot.', 'All printing is halted.'], kol: 'y' }
const DOM: StanEkranu = { e: 'home', stan: 'idle' }
const GOR: St[] = ['y', null, null, null, null]
const OK: St[] = ['g', null, null, null, null]

const goraco = (B: Budowa): Koniec => {
  const { T, H } = B
  const { LED, W } = H
  const F = H.z421 ? 1.12 : 1
  /** zbliżenia samej głowicy: ZT421 ma pasek dłuższy o W */
  const FG = H.z421 ? 1.38 : 1
  const SZ = H.z421 ? 10.6 : 5.6
  const XE = ET_X + SZ / 2
  /** pasek grzejny podniesionej głowicy (świat) */
  const PAS: V3 = [4.1 + W / 2, 18.36, 19.17]
  /** punkt obok paska: dy w górę, dz do przodu */
  const pas = (dy: number, dz: number): V3 => [PAS[0], PAS[1] + dy, PAS[2] + dz]
  const EK: V3 = [EKR.x, 23, EKR_Z]
  const S = (n: number) => B.S(n)
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  /** widok głowicy od spodu: światło z przodu, bez podłogi */
  const spod = { ...jasno({ podloga: false, cienR: 12, cienCel: PAS, klucz: [8, 22, 50] as V3, niebo: 1.2, otoczenie: 0.55 }) }

  // ═════ 1–2a. Szybki druk, warstwy rosną, nagłe zatrzymanie; potem komunikat. Jedno ujęcie ═════
  const STOP = T(1, 'stanęła') + 0.06
  const PELNE = T(1, 'świeci') - 0.02
  const glo = T(2, 'głowica')
  const gor = T(2, 'gorąca')
  const NUR = glo - 0.16
  const k1: Kl[] = [
    { t: 0, az: 46, el: 9, d: 18, cel: [XE, 15.4, 23.4], fov: 34 },
    { t: 0.9, az: 34, el: 7, d: 26, cel: [XE, 15.8, 23], fov: 32 },
    { t: STOP, az: 12, el: 5, d: 92 * F, cel: [W / 2, 21, 4], fov: 28 },
    { t: PELNE, az: 3, el: 5, d: 112 * F, cel: [W / 2, 25.5, 0], fov: 28 },
    { t: s2 - 0.1, az: -2, el: 5, d: 109 * F, cel: [W / 2, 25.5, 0], fov: 28 },
    { t: T(2, 'head') - 0.1, az: -9, el: 4, d: 27, cel: EK, fov: 27 },
    { t: NUR + 0.4, az: 3, el: 4, d: 24, cel: EK, fov: 27 },
  ]
  const s1 = haslo({ tx: 'ZA GORĄCO', ref: lot(PELNE + 0.4, k1, { dryf: 0 }), szer: 0.76, maxH: 15, gora: 34.4 })
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      const p = 30 + bieg(t, -0.6, STOP, 36)
      d.etykiety({ posuw: p, wystaje: 14, druk: 'druk', ugiecie: 0.85 })
      const stoi = t > STOP
      panel(d, t > PELNE - 0.06 ? GOR : OK)
      d.pokaz(stoi ? ALERT : DOM)
      const c = lot(t, k1)
      c.cel[1] += 0.25 * drga(t, STOP, 7, 7)
      const h = t < STOP ? 0.1 + 0.36 * k(t, 0, STOP, (x) => x) + 0.012 * Math.sin(t * 22) : lerp(0.46, 1, k(t, STOP, PELNE, IO))
      cieplo(d, h, { pom: 0.3 * k(t, STOP + 0.25, PELNE + 0.1, IO) })
      s1(d, c, oknoSlowa(t, PELNE + 0.02, s2 - 0.04), TUSZ, { dy: -0.9 * (1 - k(t, PELNE + 0.02, PELNE + 0.3, OUT)) })
      return { kadr: c, ust: zalane(ZOLTE, { ...cien(c), cien: 0.34 }) }
    },
  })
  B.dz('druk', 0, 0.5, { dl: STOP })
  B.dz('uderzenie', STOP, 1)
  B.dz('szum', STOP + 0.3, 0.5)
  B.dz('lampka', PELNE - 0.06, 0.9)
  B.dz('uderzenie', PELNE + 0.04, 0.9)
  B.dz('szum', s2 + 0.1, 0.4)
  B.podpis('STATUS na żółto', LED(0), T(1, 'świeci') + 0.1, s2 - 0.1, -380, 120)
  B.dz('dotyk', T(2, 'head'), 0.6)

  // ═════ 2b–3a. Głowica od spodu: gorący pasek stygnie razem z kadrem ═════
  const prz = T(2, 'przerwę')
  const dot = T(3, 'dotykaj')
  const moze = T(3, 'może')
  const ost = T(3, 'ostygnie')
  const dru = T(3, 'drukarka')
  const rus = T(3, 'ruszy')
  const SPAD = dru - 0.2
  const k2: Kl[] = [
    { t: NUR - 0.1, az: 26, el: -20, d: 40 * FG, cel: pas(0.1, -0.5), fov: 28 },
    { t: gor + 0.15, az: 10, el: -27, d: 20 * FG, cel: pas(-0.6, -0.1), fov: 28 },
    { t: s3 + 0.1, az: -2, el: -26, d: 23 * FG, cel: pas(-0.1, -0.1), fov: 28 },
    { t: ost, az: -16, el: -22, d: 27 * FG, cel: pas(0.5, -0.5), fov: 28 },
    { t: SPAD + 0.5, az: -20, el: -20, d: 30 * FG, cel: pas(0.5, -0.7), fov: 28 },
  ]
  const chlod = (t: number) => 1 - k(t, s3 + 0.35, ost + 0.45, (x) => x * x * (2.2 - 1.2 * x))
  B.ujecie({
    od: NUR,
    sc: wGore(NUR),
    poza: (d, t) => {
      samaGlowica(d)
      const q = chlod(t)
      pasek(d, k(t, NUR, gor, (x) => 0.55 + 0.45 * x) * q)
      cieplo(d, q, { pom: 0.34 * k(q, 0.72, 1, (x) => x) })
      return { kadr: lot(t, k2), ust: spod }
    },
  })
  B.podpis('za gorąca', [PAS[0] + 3 + W / 3, PAS[1], PAS[2]], T(2, 'za') - 0.04, prz - 0.5, 300, 210)
  B.napis('przerwa w druku', prz - 0.34, s3 + 0.2)
  B.N.push({ od: prz - 0.34, doo: s3 + 0.2, el: (t) => <Znaczek t={t} od={prz - 0.34} doo={s3 + 0.2} x={610} r="pauza" /> })
  B.napis('nie dotykaj głowicy', dot - 0.04, moze - 0.1)
  B.napis('może poparzyć', moze - 0.04, ost - 0.08)
  B.N.push({ od: moze - 0.04, doo: ost - 0.08, el: (t) => <Znaczek t={t} od={moze - 0.04} doo={ost - 0.08} x={615} r="uwaga" /> })
  B.dz('szum', NUR + 0.1, 0.5)
  B.dz('syk', s3 + 0.35, 0.6)
  B.dz('lampka', moze, 0.5)
  B.dz('syk', ost - 0.1, 0.35)

  // ═════ 3b–5. Drukarka sama rusza; komunikat wraca; wolne miejsce wokół; termometr. Jedno ujęcie ═════
  const sam = T(3, 'sama')
  const wra = T(4, 'wraca')
  const pow = T(4, 'powietrze')
  const zos = T(4, 'zostaw')
  const kaz = T(4, 'każdej')
  const nic = T(4, 'nic')
  const czt = T(5, 'czterdzieści')
  const C40 = czt + 0.3
  const RYS = wra + 0.1 // obrys wolnego miejsca rysuje się od przodu
  const ROZ = zos - 0.1 // i rozsuwa na boki
  const ZW = s5 - 0.5 // zwija się przed termometrem
  const k3: Kl[] = [
    { t: SPAD - 0.1, az: 10, el: 7, d: 62, cel: [XE, 17.6, 10], fov: 28 },
    { t: rus, az: 20, el: 11, d: 52, cel: [XE, 16, 14], fov: 28 },
    { t: s4 + 0.1, az: 24, el: 22, d: 122 * F, cel: [W / 2, 14, 0], fov: 28 },
    { t: wra + 0.3, az: 22, el: 30, d: 132 * F, cel: [W / 2, 10, 0], fov: 28 },
    { t: kaz + 0.2, az: -14, el: 36, d: 158 * F, cel: [W / 2, 4, 5], fov: 28 },
    { t: nic + 0.1, az: -22, el: 14, d: 138 * F, cel: [W / 2, 10, 0], fov: 28 },
    { t: s5 - 0.1, az: -20, el: 5, d: 128 * F, cel: [W / 2 + 4, 17, 0], fov: 28 },
    { t: s5 + 0.5, az: -13, el: 5, d: 128 * F, cel: [W / 2 + 19 * F, 17, 0], fov: 28 },
    { t: czt, az: -9, el: 5, d: 126 * F, cel: [W / 2 + 19 * F, 17, 0], fov: 28 },
    { t: s6 + 0.3, az: -6, el: 5, d: 124 * F, cel: [W / 2 + 19 * F, 17, 0], fov: 28 },
  ]
  const ST = (t: number) => Math.round(lerp(18, 40, k(t, s5 + 0.3, C40, IO)))
  const naSkali = (st: number) => 0.13 + 0.0125 * st
  /** odstęp obrysu od drukarki: ciasno, kiedy komunikat wraca; szeroko od „zostaw” */
  const mS = (t: number) => lerp(1.6, 15, k(t, ROZ, kaz + 0.4, IO))
  const ileS = (t: number) => k(t, RYS, RYS + 0.7, IO) * (1 - k(t, ZW, s5 + 0.2, IO))
  const strzS = (t: number) => k(t, ROZ + 0.05, kaz + 0.45, OUT) * (1 - k(t, ZW - 0.2, s5, IO))
  const p3 = (d: Drukarka, t: number) => {
    const gorac = t > wra - 0.04 && t < nic
    const zimno = t > sam - 0.1 && !gorac
    panel(d, zimno ? OK : GOR)
    d.pokaz(zimno ? DOM : ALERT)
    const p = 10 + bieg(t, rus - 0.02, s4 + 0.14, 13)
    d.etykiety({ posuw: p, wystaje: Math.min(14, 2.7 + p - 10), druk: 'druk', ugiecie: 0.85 })
    strefa(d, mS(t), ileS(t), strzS(t))
    const c = lot(t, k3)
    if (t < s5 + 0.1) {
      // ciepło rośnie, gdy komunikat wraca i jest ciasno; opada, gdy obrys się rozsuwa
      const h = lerp(0.08, 0.86, k(t, wra - 0.06, pow, IO)) * (1 - 0.72 * k(t, ROZ, nic + 0.2, IO))
      cieplo(d, lerp(h, naSkali(18), k(t, s5 - 0.35, s5 + 0.1, IO)), { pom: 0.22 * k(h, 0.62, 0.83, (x) => x), szer: lerp(0.4, 0.004, k(t, s5 - 0.5, s5 + 0.1)), gor: miesz(ZOLTE, '#FBE6A6', k(t, s5 - 0.4, s5 + 0.1)) })
    } else {
      const st = lerp(18, 40, k(t, s5 + 0.3, C40, IO))
      cieplo(d, naSkali(st), { szer: 0.004, gor: miesz('#FBE6A6', ZOLTE, k(st, 18, 40, (x) => x)), linia: 0.004 * k(t, s5, s5 + 0.2) * (1 + 0.8 * Math.abs(drga(t, C40, 4, 5))) })
    }
    return { kadr: c, ust: zalane(BLEKIT, { ...cien(c), cienR: Math.max(cien(c).cienR ?? 40, t > s4 - 0.2 ? 46 : 0), cien: 0.3 }) }
  }
  B.ujecie({ od: SPAD, sc: wDol(SPAD), poza: p3 })
  B.napis('ruszy sama', sam - 0.06, s4 - 0.06)
  B.napis('komunikat wraca', wra - 0.06, zos - 0.12)
  B.napis('wolne miejsce z każdej strony', zos - 0.04, nic - 0.06)
  B.napis('nic pod drukarką', nic, s5 - 0.1, { x: 1010 })
  B.N.push({ od: nic, doo: s5 - 0.1, el: (t) => <Znaczek t={t} od={nic} doo={s5 - 0.1} x={600} r="pod" /> })
  B.dz('szum', SPAD + 0.1, 0.4)
  B.dz('lampka', sam - 0.1, 0.9)
  B.dz('druk', rus, 0.45, { dl: s4 - rus })
  B.dz('lampka', wra, 0.9)
  B.dz('powietrze', ROZ + 0.1, 0.6)
  B.dz('wysun', kaz + 0.1, 0.5)
  // termometr: podziałka przy prawym brzegu, liczba jedzie razem z poziomem
  B.N.push({
    od: s5 - 0.1,
    doo: s6 + 0.3,
    el: (t) => {
      const o = k(t, s5 - 0.1, s5 + 0.15) * (1 - k(t, s6 - 0.16, s6 - 0.02))
      const y = (v: number) => 1080 * (1 - v)
      const st = lerp(18, 40, k(t, s5 + 0.3, C40, IO))
      return (
        <div style={{ position: 'absolute', inset: 0, opacity: o, color: TUSZ }}>
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            {Array.from({ length: 11 }, (_, i) => (
              <path key={i} d={`M1920 ${y(naSkali(i * 5)).toFixed(1)}h${-(i % 2 ? 44 : 84) * k(t, s5 - 0.1 + i * 0.02, s5 + 0.1 + i * 0.02, OUT)}`} stroke={TUSZ} strokeWidth={i % 2 ? 6 : 9} />
            ))}
          </svg>
          {[0, 10, 20, 30, 40, 50].map((v) => (
            <div key={v} style={{ position: 'absolute', right: 14, top: y(naSkali(v)) - 64, fontSize: 48, lineHeight: '58px', fontWeight: v === 40 ? 800 : 600, fontVariantNumeric: 'tabular-nums' }}>{v}</div>
          ))}
          <div style={{ position: 'absolute', left: 1130, width: 580, opacity: k(t, s5 + 0.28, s5 + 0.46), top: y(naSkali(st)) + 34, fontSize: 220, lineHeight: 1, fontWeight: 800, letterSpacing: '-0.04em', whiteSpace: 'nowrap', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{ST(t)} °C</div>
        </div>
      )
    },
  })
  B.napis('w pomieszczeniu najwyżej', T(5, 'pomieszczeniu') - 0.1, s6 - 0.1, { x: 1370 })
  B.dz('licznik', s5 + 0.5, 0.5)
  B.dz('klik', C40, 1)
  B.dz('uderzenie', C40, 0.5)

  // ═════ 6. Wolniejszy druk: etykiety zwalniają, warstwy opadają ═════
  const zwo = T(6, 'zwolnij')
  const MENU = T(6, 'menu') - 0.12
  const k6: Kl[] = [
    { t: s6 - 0.1, az: -24, el: 26, d: 34, cel: [XE, 13.5, 24], fov: 30 },
    { t: zwo, az: -12, el: 22, d: 32, cel: [XE, 13.5, 24.2], fov: 30 },
    { t: MENU + 0.4, az: 8, el: 18, d: 35, cel: [XE, 14, 24], fov: 30 },
  ]
  /** droga etykiet, które od chwili a zwalniają z v0 do v1 w ciągu dl */
  const droga = (t: number, t0: number, a: number, dl: number, v0: number, v1: number) => {
    const u = Math.max(0, Math.min(dl, t - a))
    return v0 * (Math.min(t, a) - t0) + (v0 * u - ((v0 - v1) * u * u) / (2 * dl)) + v1 * Math.max(0, t - a - dl)
  }
  B.ujecie({
    od: s6 - 0.04,
    sc: wGore(s6 - 0.04),
    poza: (d, t) => {
      panel(d, OK)
      d.pokaz(DOM)
      d.etykiety({ posuw: 20 + droga(t, s6 - 0.2, zwo + 0.1, 0.5, 38, 5), wystaje: 14, druk: 'druk', ugiecie: 0.85 })
      cieplo(d, lerp(0.72, 0.2, k(t, zwo + 0.1, MENU + 0.2, IO)), { pom: 0.24 * (1 - k(t, zwo, zwo + 0.5)) })
      const c = lot(t, k6)
      return { kadr: c, ust: zalane(ZOLTE, { ...cien(c), cien: 0.3 }) }
    },
  })
  B.napis('wolniejszy druk', zwo - 0.04, MENU - 0.1)
  B.dz('szum', s6 + 0.1, 0.5)
  B.dz('druk', s6, 0.5, { dl: zwo + 0.3 - s6 })
  B.dz('prasa', zwo + 0.2, 0.4)

  /** pionowa wstęga etykiet obok ekranu: jedzie tak szybko, jak ustawiono, i pokazuje, jak mocny jest druk */
  const wstega = (d: Drukarka, x0: number, yG: number, zz: number, posuw: number, moc: number, dl = 34) => {
    const s = d.tasmy[0]
    s.ustaw(0, dl, (q) => [zz, yG - q], x0, posuw, 'druk')
    s.gestosc({ od: -1e5, l: moc, p: moc })
  }
  // ═════ 6–7. Print Speed, potem Darkness; obok cały czas widać skutek ═════
  const kla = T(6, 'druku')
  const spi = T(6, 'druku', 2)
  const mni = T(6, 'mniejszą')
  const dar = T(7, 'zaczernienie')
  const ust = T(7, 'ustaw')
  const PLUS = T(7, 'druk') + 0.1
  const V = [6, 5, 4, 3]
  const VK = [0, 1, 2].map((i) => mni - 0.1 + i * 0.24)
  const DK = [0, 1, 2, 3].map((i) => ust + 0.12 + i * 0.26)
  const D = [20, 18, 16, 14, 12]
  const ktory = (t: number, K: number[]) => K.filter((a) => t >= a).length
  const nac = (t: number, K: number[]) => K.some((a) => t >= a - 0.02 && t < a + 0.1)
  const lista: StanEkranu = { e: 'lista', karta: 2, nag: 'Print', poz: LISTA_JAKOSC() }
  const lista2: StanEkranu = { e: 'lista', karta: 2, nag: 'Print', poz: LISTA_JAKOSC({ predkosc: '3.0' }) }
  lotMenu(
    B,
    [
      { od: MENU + 0.02, e: { e: 'druk' }, tr: kla, traf: 0, r: R_EK(WIERSZ(0)[1] + 38) },
      { od: kla + 0.28, e: lista, tr: spi, traf: 2, r: R_LISTA(2) },
      { od: spi + 0.26, e: (t) => ({ e: 'liczba', karta: 2, nag: 'Print', nazwa: 'Print Speed', v: V[ktory(t, VK)], min: 2, max: 6, d: 1, traf: nac(t, VK) ? -1 : undefined }) },
      { od: s7 + 0.1, e: lista2, tr: dar, traf: 1, r: R_LISTA(1) },
      { od: dar + 0.26, e: (t) => ({ e: 'liczba', karta: 2, nag: 'Print', nazwa: 'Darkness', v: t >= PLUS ? 14 : D[ktory(t, DK)], min: 0, max: 30, d: 1, traf: t >= PLUS - 0.02 && t < PLUS + 0.1 ? 1 : nac(t, DK) ? -1 : undefined }) },
    ],
    s8 + 0.5
  )
  const u = B.U[B.U.length - 1]
  const p0 = u.poza
  u.sc = wGore(MENU)
  u.poza = (d, t) => {
    const r = p0(d, t)
    const jasn = t >= DK[3] && t < PLUS ? 0.42 : 1
    wstega(d, 17, 74, 0, droga(t, MENU - 0.2, VK[0], 0.8, 36, 6), jasn, 40)
    cieplo(d, lerp(lerp(0.62, 0.36, k(t, VK[0], VK[2] + 0.4, IO)), 0.04, k(t, DK[0], PLUS + 0.2, IO)), {})
    // ekran niżej i dalej: ścieżka i napisy stoją nad nim, wstęga etykiet zostaje z prawej
    const c = wBok(r.kadr, -0.15)
    const o = c.poz.map((v, i) => c.cel[i] + (v - c.cel[i]) * 1.42) as V3
    return { kadr: { ...c, poz: o, dy: 0.07 }, ust: { ...r.ust, tlo: BLEKIT } }
  }
  B.sciezka([['Menu', MENU + 0.1], ['Print', T(6, 'druk') - 0.06], ['Print Quality', T(6, 'jakość') - 0.06], ['Print Speed', T(6, 'prędkość') - 0.06]], mni - 0.16)
  B.napis('mniejsza liczba', mni - 0.1, s7 - 0.06)
  B.sciezka([['Print Quality', T(7, 'sprawdź')], ['Darkness', dar - 0.06]], ust - 0.1)
  B.napis('najniższa, przy której druk jest wyraźny', T(7, 'najniższą') - 0.06, s8 - 0.06, { rozm: 54 })
  for (const a of [...VK, ...DK, PLUS]) B.dz('klik', a, 0.55)
  B.dz('wysun', MENU + 0.2, 0.5)

  // ═════ 8. STATUS zielony: GOTOWE ═════
  const zie = T(8, 'zielony')
  const ZG = zie - 0.08
  const L0 = LED(0)
  const k8: Kl[] = [
    { t: s8 - 0.1, az: -16, el: 5, d: 13, cel: [L0[0] + 2.4, L0[1] - 0.6, L0[2]], fov: 27 },
    { t: ZG, az: -4, el: 5, d: 15, cel: [L0[0] + 3, L0[1] - 1.2, L0[2]], fov: 27 },
    { t: ZG + 0.62, az: 10, el: 5, d: 112 * F, cel: [W / 2, 25, 0], fov: 28 },
    { t: s9 + 0.3, az: 3, el: 5, d: 108 * F, cel: [W / 2, 25, 0], fov: 28 },
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(s9 - 0.5, k8, { dryf: 0 }), szer: 0.74, maxH: 15 })
  B.ujecie({
    od: s8 - 0.06,
    sc: wDol(s8 - 0.06),
    poza: (d, t) => {
      panel(d, t > ZG ? OK : GOR)
      d.pokaz(DOM)
      const p = bieg(t, ZG + 0.4, s9, 14)
      d.etykiety({ posuw: p, wystaje: Math.min(15, -0.2 + p), druk: 'druk', ugiecie: 0.85 })
      const c = lot(t, k8)
      const x = k(t, ZG, ZG + 0.36, IOQ)
      if (x > 0) cieplo(d, x, { szer: 0.003, gor: ZIEL })
      else cieplo(d, 0.04, {})
      s8w(d, c, oknoSlowa(t, ZG + 0.56, s9 - 0.03), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZG + 0.56, ZG + 0.82, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, cien(c)) }
    },
  })
  B.podpis('STATUS', L0, T(8, 'status') - 0.04, ZG - 0.1, -150, -230)
  B.dz('szum', s8, 0.4)
  B.dz('lampka', ZG, 1)
  B.dz('uderzenie', ZG + 0.6, 0.9)
  B.dz('druk', ZG + 0.4, 0.35, { dl: s9 - ZG - 0.5 })

  // ═════ 9. Komunikat jest, a głowica zimna ═════
  const zgl = T(9, 'zgłoś')
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  const w = T(9, 'wraca')
  const g9 = T(9, 'głowica')
  const k9: Kl[] = [
    { t: s9 - 0.1, az: -12, el: 5, d: 28, cel: EK, fov: 27 },
    { t: g9 + 0.3, az: 5, el: 4, d: 24, cel: EK, fov: 27 },
  ]
  B.ujecie({
    od: s9 - 0.05,
    sc: wDol(s9 - 0.05),
    poza: (d, t) => {
      const a = t > w - 0.06
      panel(d, a ? GOR : OK)
      d.pokaz(a ? ALERT : DOM)
      cieplo(d, lerp(0.06, 0.86, k(t, w - 0.06, w + 0.42, OUT)), { pom: 0.2 * k(t, w, w + 0.42) })
      const c = lot(t, k9)
      return { kadr: c, ust: zalane(ZOLTE, cien(c)) }
    },
  })
  B.dz('szum', s9, 0.4)
  B.dz('lampka', w - 0.06, 1)
  const kz: Kl[] = [
    { t: g9 - 0.2, az: 20, el: -22, d: 30 * FG, cel: pas(0.4, -0.4), fov: 28 },
    { t: zgl + 0.3, az: 2, el: -26, d: 22 * FG, cel: pas(-0.2, -0.1), fov: 28 },
  ]
  B.ujecie({
    od: g9 - 0.16,
    sc: wDol(g9 - 0.16),
    poza: (d, t) => {
      samaGlowica(d)
      cieplo(d, 0, { zim: miesz(BLEKIT, MROZ, k(t, g9, g9 + 0.8)) })
      return { kadr: lot(t, kz), ust: spod }
    },
  })
  B.napis('głowica jest chłodna', g9 + 0.06, zgl - 0.14)
  B.dz('szum', g9 - 0.06, 0.4)
  scenaKoncowa(B, { ...q, p: PAS })
  return q
}

export const Zt411HeadOverTemp = utworzFilm('ZT411', goraco)
export const Zt421HeadOverTemp = utworzFilm('ZT421', goraco)
