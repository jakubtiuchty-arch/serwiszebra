import React from 'react'
import * as THREE from 'three'
import type { V3 } from '../hc100/silnik'
import { IO, OUT, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { IOQ, bieg, jasno, lot, type Kl } from '../zt231/Film'
import { ALERTY, KAFEL, LISTA_JAKOSC, WIERSZ, type StanEkranu } from './ekrany'
import { EKR, EKR_Z, ET_X, GL_KAT, GL_OS, IX, IY, SZER_W, naPanelu, type Drukarka } from './model'
import { M, R_EK, R_LISTA, ZIEL, ZOLTE, cien, haslo, lotMenu, miesz, oknoSlowa, panel, samaGlowica, scenaKoncowa, utworzFilm, wBok, zalane, type Budowa, type Koniec, type St } from './Zestaw'

// „Head Over Temp” na ZT610 i ZT620: głowica jest za gorąca i druk staje w połowie pracy.
// Motyw: ciepło paska grzejnego. Kadr jest termometrem: poziome warstwy od błękitu po pomarańcz podnoszą się, zatrzymują druk i opadają.
// Gdy robi się goręcej, nowa scena wchodzi od dołu; gdy chłodniej, od góry. Wolne miejsce dookoła drukarki rysuje przerywana linia na podłodze.
// W ciszy (11–14 s) stygnie tylko pasek i tło; na powrót muzyki (14,0 s) z góry wjeżdża drukarka i sama rusza dalej.
// Fakty: instrukcja ZT610/ZT620 z ekranem dotykowym (Head Over Temp: STATUS stale żółty, druk rusza sam; miejsce, 40 °C; Menu › Print › Print Quality).

const BLEKIT = '#BFDCEB'
const MROZ = '#8CBEDC'
const POMAR = '#EF8A1B'
/** obrys drukarki na podłodze (cm; prawy brzeg ZT620 dalej o W) */
const OBR = { x0: -13.4, x1: 13.4, z0: -24.4, z1: 24.7 }

// ───────────────────────── własne dodatki do modelu ─────────────────────────

type Strzalka = { g: THREE.Group; trzon: THREE.Mesh; grot: THREE.Mesh }
type Dodane = { tlo: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; zar: THREE.ShaderMaterial; zarG: THREE.Group; strefa: THREE.Group; kreski: THREE.Mesh[]; strzalki: Strzalka[]; pret: THREE.Object3D[] }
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
  // Pasek leży w układzie głowicy tak jak w modelu (dwie ścianki: z 19,8 → 19,0 → 18,1), tuż pod nim.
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
  for (const [z0, y0, z1, y1, v0, v1] of [[19.8, 28.74, 19.0, 28.65, 0, 0.5], [19.0, 28.65, 18.1, 28.7, 0.5, 1]]) {
    const g = new THREE.BufferGeometry()
    const e = 0.03
    const xa = -2.5
    const xb = 9.8 + d.W
    g.setAttribute('position', new THREE.Float32BufferAttribute([xa, y0 - e, z0, xb, y0 - e, z0, xa, y1 - e, z1, xb, y1 - e, z1], 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, v0, 1, v0, 0, v1, 1, v1], 2))
    g.setIndex([0, 2, 1, 1, 2, 3])
    const m = new THREE.Mesh(g, zar)
    m.renderOrder = 3
    zarG.add(m)
  }
  // prowadnik taśmy i oś trzymają się płyty mechanizmu: w widoku samej głowicy wisiałby w powietrzu
  const pret: THREE.Object3D[] = []
  d.glowica.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    m.geometry.computeBoundingBox()
    const s = m.geometry.boundingBox!.getCenter(new THREE.Vector3())
    if (Math.hypot(s.y - 28.35, s.z - 8.6) < 0.1 || (Math.hypot(s.y - GL_OS[1], s.z - GL_OS[0]) < 0.1 && s.x > 9)) pret.push(m)
  })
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
  const n: Dodane = { tlo, zar, zarG, strefa, kreski, strzalki, pret }
  const zeruj = () => {
    tlo.visible = zarG.visible = strefa.visible = false
    tlo.material.uniforms.uL.value.set(-1, 0)
    for (const o of pret) o.visible = true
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
/** sama podniesiona głowica od spodu */
const odSpodu = (d: Drukarka) => {
  samaGlowica(d)
  for (const o of dodane(d).pret) o.visible = false
}
/**
 * Wolne miejsce wokół drukarki na podłodze: m = odstęp obrysu od podstawy (cm), ile = jaka część obrysu jest narysowana
 * (rysuje się od środka przodu w obie strony), s = długość strzałek (0 = brak).
 */
const strefa = (d: Drukarka, m: number, ile: number, s: number) => {
  const { strefa: g, kreski, strzalki } = dodane(d)
  g.visible = ile > 0.002 || s > 0.02
  if (!g.visible) return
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
      q.scale.set(poziomo ? dlK : 0.6, 1, poziomo ? 0.6 : dlK)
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
/** znak obok płytki napisu: trójkąt ostrzeżenia albo pauza; x = środek znaku */
const Znaczek: React.FC<{ t: number; od: number; doo: number; x: number; r: 'uwaga' | 'pauza' }> = ({ t, od, doo, x, r }) => {
  const s = k(t, od, od + 0.2, OUT) * (1 + 0.1 * drga(t, od + 0.12, 5, 7))
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, doo - 0.12, doo) }}>
      <g transform={`translate(${x} 124) scale(${s})`}>
        {r === 'uwaga' ? (
          <>
            <path d="M0 -50L58 46H-58Z" fill={TUSZ} stroke={TUSZ} strokeWidth={14} strokeLinejoin="round" />
            <path d="M0 -22V14M0 30V31" stroke={ZOLTE} strokeWidth={13} strokeLinecap="round" />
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
/**
 * Schemat 2D „nic miękkiego pod spodem”: bok drukarki na nóżkach, pod nią płynie powietrze; w chwili a wsuwa się miękka podkładka
 * i zatrzymuje strzałki, w chwili b przekreśla ją czerwona kreska.
 */
const Podkladka: React.FC<{ t: number; od: number; a: number; b: number; doo: number; x: number; y: number }> = ({ t, od, a, b, doo, x, y }) => {
  const we = k(t, od, od + 0.28, OUT)
  const wy = k(t, doo - 0.16, doo)
  const p = k(t, a, a + 0.4, IO)
  const kr = k(t, b, b + 0.24, IO)
  const fala = (x0: number, x1: number, y0: number) => Array.from({ length: 9 }, (_, i) => `${i ? 'L' : 'M'}${lerp(x0, x1, i / 8)} ${y0 + (i % 2 ? 7 : 0)}`).join('')
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - wy }}>
      <defs>
        <clipPath id="zt610-podkladka">
          <rect x={-240} y={-230} width={480} height={460} rx={34} />
        </clipPath>
      </defs>
      <g transform={`translate(${x} ${y + 26 * (1 - we)}) scale(${lerp(0.86, 1, we)})`} opacity={Math.min(1, we * 2)}>
        <rect x={-240} y={-230} width={480} height={460} rx={34} fill="#FFFFFF" />
        <g clipPath="url(#zt610-podkladka)">
          {/* powietrze pod spodem: płynie, dopóki nie zatka go podkładka */}
          {[0, 1, 2, 3].map((i) => {
            const f = (t * 0.9 + i / 4) % 1
            const xx = lerp(-215, 215, f)
            return <path key={i} d={`M${xx - 26} 129h48m-14 -12l14 12l-14 12`} fill="none" stroke="#2E86B8" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" opacity={(1 - p) * Math.min(1, 6 * f, 6 * (1 - f))} />
          })}
          {/* bok drukarki: profil z dziobem nad wylotem, okno w drzwiach, niskie nóżki; na miękkim się zapadają */}
          <g transform={`translate(0 ${-10 * p})`}>
            <rect x={-132} y={104} width={36} height={44} rx={6} fill={TUSZ} />
            <rect x={96} y={104} width={36} height={44} rx={6} fill={TUSZ} />
            <path d="M-150 -136H136L142 -132L149 -104L137 -90L148 82L138 112H-150Z" fill={TUSZ} />
            <path d="M-108 -104H76L92 -88V-24L72 -6H-108Z" fill="none" stroke="#FFFFFF" strokeWidth={7} strokeLinejoin="round" />
            <path d="M-150 34H142" stroke="#FFFFFF" strokeWidth={5} />
          </g>
          <g transform={`translate(${lerp(460, 0, p)} 0)`}>
            <path d={`${fala(-196, 196, 98)}L196 138Q196 148 186 148H-186Q-196 148 -196 138Z`} fill={POMAR} />
          </g>
          <rect x={-240} y={148} width={480} height={8} fill={TUSZ} />
          <path d="M-190 190L190 -180" pathLength={1} stroke="#E5241B" strokeWidth={30} strokeLinecap="round" strokeDasharray={`${kr} 2`} opacity={kr > 0 ? 1 : 0} />
        </g>
      </g>
    </svg>
  )
}

/** chwila zmiany stanu między dwiema klatkami (rozmycie ruchu nie miesza wtedy dwóch ekranów w jednej klatce) */
const miedzy = (t: number) => (Math.round(t * 60) + 0.5) / 60

const ALERT: StanEkranu = ALERTY.overTemp
const DOM: StanEkranu = { e: 'home', stan: 'idle' }
const GOR: St[] = ['y', null, null, null, null]
const OK: St[] = ['g', null, null, null, null]

const goraco = (B: Budowa): Koniec => {
  const { T, H } = B
  const { LED, W } = H
  // ZT620 jest szersza: kadry ogólne z większej odległości i z celem na środku bryły, zbliżenia głowicy i etykiet też szersze
  const F = H.z620 ? 1.13 : 1
  const FG = H.z620 ? 1.4 : 1
  const P = W / 2
  const XE = ET_X + SZER_W[H.w] / 2
  /** pasek grzejny podniesionej głowicy (świat): linia druku z = 19,0, y = 28,65 obrócona o kąt otwarcia */
  const PAS: V3 = (() => {
    const [a, b] = [19.0 - GL_OS[0], 28.65 - GL_OS[1]]
    return M(3.65 + P, GL_OS[1] + b * Math.cos(GL_KAT) + a * Math.sin(GL_KAT), GL_OS[0] + a * Math.cos(GL_KAT) - b * Math.sin(GL_KAT))
  })()
  /** punkt obok paska: dy w górę, dz do przodu */
  const pas = (dy: number, dz: number): V3 => [PAS[0], PAS[1] + dy, PAS[2] + dz]
  const S = (n: number) => B.S(n)
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  /** górna połowa ekranu razem z diodami */
  const EK = (dx = 0, dy = 0): V3 => naPanelu(EKR.x + 0.3 + dx, 27.4 + dy, EKR_Z)

  // ═════ 1. Szybki druk, warstwy rosną; na słowie „stanęła” etykiety stają, żółty dochodzi do góry kadru ═════
  const STOP = miedzy(T(1, 'stanęła') + 0.05)
  const PELNE = T(1, 'świeci') - 0.05
  const hea = T(2, 'head')
  const k1: Kl[] = [
    { t: 0, az: 44, el: 6, d: 23 + W, cel: [XE, 27.0, 22.0], fov: 32 },
    { t: 0.9, az: 34, el: 6, d: 32 + W, cel: [XE, 26.8, 21.6], fov: 31 },
    { t: STOP, az: 14, el: 5, d: 90 * F, cel: [P, 24, 6], fov: 28 },
    { t: PELNE - 0.3, az: 4, el: 5, d: 116 * F, cel: [P, 24.4, 0], fov: 28 },
    { t: s2 - 0.05, az: -3, el: 5, d: 113 * F, cel: [P, 24.4, 0], fov: 28 },
    { t: s2 + 0.66, az: -7, el: 4, d: 25, cel: EK(), fov: 27 },
    { t: hea - 0.2, az: -2, el: 3, d: 21, cel: EK(), fov: 27 },
  ]
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      const p = 30 + bieg(t, -0.6, STOP, 36)
      d.barwiaca({ posuw: p })
      d.etykiety({ posuw: p, wystaje: 13, druk: 'druk', ugiecie: 0.85 })
      const stoi = t > STOP
      panel(d, stoi ? GOR : OK)
      d.pokaz(stoi ? ALERT : DOM)
      const c = lot(t, k1)
      c.cel[1] += 0.25 * drga(t, STOP, 7, 7)
      const h = t < STOP ? 0.1 + 0.36 * k(t, 0, STOP, (x) => x) + 0.012 * Math.sin(t * 22) : lerp(0.46, 1, k(t, STOP, PELNE, IO))
      cieplo(d, h, { pom: 0.3 * k(t, STOP + 0.25, PELNE + 0.1, IO) })
      return { kadr: c, ust: zalane(ZOLTE, cien(c)) }
    },
  })
  B.podpis('STATUS na żółto', H.LEDbok, T(1, 'status') - 0.04, s2 - 0.08, -330, -130)
  B.dz('druk', 0, 0.5, { dl: STOP })
  B.dz('uderzenie', STOP, 1)
  B.dz('lampka', STOP + 0.05, 0.8)
  B.dz('szum', STOP + 0.4, 0.5)
  B.dz('dotyk', T(1, 'status'), 0.5)
  B.dz('szum', s2 + 0.15, 0.4)

  // ═════ 2. Komunikat z ekranu wielkimi literami; najgorętsza warstwa zalewa kadr z ekranu ═════
  const glo = T(2, 'głowica')
  const gor = T(2, 'gorąca')
  const NUR = glo - 0.1
  const POM = hea - 0.36
  const k2: Kl[] = [
    { t: POM, az: 6, el: 5, d: 121 * F, cel: [P, 25.4, 0], fov: 28 },
    { t: NUR + 0.4, az: 2, el: 5, d: 117 * F, cel: [P, 25.4, 0], fov: 28 },
  ]
  const s2w = haslo({ tx: 'HEAD OVER TEMP', ref: lot(hea + 0.5, k2, { dryf: 0 }), szer: 0.86 })
  B.ujecie({
    od: POM,
    krag: { p: H.EKR, dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k2)
      panel(d, GOR)
      d.pokaz(ALERT)
      d.barwiaca({})
      d.etykiety({ posuw: 0, wystaje: 13, druk: 'druk', ugiecie: 0.85 })
      s2w(d, c, oknoSlowa(t, hea - 0.06, NUR - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, hea - 0.06, hea + 0.2, OUT)) })
      return { kadr: c, ust: zalane('#D9640F', cien(c)) }
    },
  })
  B.dz('szum', POM + 0.1, 0.45)
  B.dz('uderzenie', hea, 1)

  // ═════ 2b–3a. Głowica od spodu: gorący pasek stygnie razem z kadrem (muzyka prawie milknie na 11,0 s) ═════
  const sta = T(2, 'druk')
  const dot = T(3, 'dotykaj')
  const moze = T(3, 'może')
  const ost = T(3, 'ostygnie')
  const RUSZ = 14.0 // powrót muzyki
  const k3: Kl[] = [
    { t: NUR - 0.1, az: 28, el: -18, d: 44 * FG, cel: pas(0.5, -1.5), fov: 28 },
    { t: gor + 0.15, az: 10, el: -26, d: 27 * FG, cel: pas(-0.5, -1.2), fov: 28 },
    { t: s3 + 0.1, az: -4, el: -25, d: 29 * FG, cel: pas(-0.1, -1.2), fov: 28 },
    { t: moze, az: -15, el: -21, d: 32 * FG, cel: pas(0.4, -1.6), fov: 28 },
    { t: RUSZ + 0.5, az: -21, el: -19, d: 35 * FG, cel: pas(0.5, -1.9), fov: 28 },
  ]
  const chlod = (t: number) => 1 - k(t, s3 + 0.3, RUSZ, (x) => x * (1.5 - 0.5 * x))
  B.ujecie({
    od: NUR,
    sc: wGore(NUR),
    poza: (d, t) => {
      odSpodu(d)
      const c = lot(t, k3)
      const q = chlod(t)
      pasek(d, k(t, NUR, gor, (x) => 0.55 + 0.45 * x) * q)
      cieplo(d, q, { pom: 0.34 * k(q, 0.72, 1, (x) => x) })
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.podpis('za gorąca', [PAS[0] + 3.4 + P * 0.8, PAS[1], PAS[2]], T(2, 'za') - 0.04, sta - 0.2, 330, 250)
  B.napis('druk stanął', sta - 0.12, s3 + 0.1)
  B.N.push({ od: sta - 0.12, doo: s3 + 0.26, el: (t) => <Znaczek t={t} od={sta - 0.12} doo={s3 + 0.26} x={690} r="pauza" /> })
  B.napis('poczekaj', T(3, 'poczekaj') - 0.04, dot - 0.1)
  B.napis('nie dotykaj głowicy', dot - 0.04, moze - 0.1)
  B.napis('może poparzyć', moze - 0.04, RUSZ + 0.06)
  B.N.push({ od: moze - 0.04, doo: RUSZ + 0.12, el: (t) => <Znaczek t={t} od={moze - 0.04} doo={RUSZ + 0.12} x={640} r="uwaga" /> })
  B.dz('szum', NUR + 0.1, 0.5)
  B.dz('syk', s3 + 0.35, 0.6)
  B.dz('lampka', moze, 0.5)
  B.dz('syk', moze + 0.5, 0.3)

  // ═════ 3b–5. Drukarka sama rusza; komunikat wraca; wolne miejsce dookoła; nic miękkiego pod spodem; termometr. Jedno ujęcie ═════
  const ZIM = miedzy(ost + 0.12) // głowica ostygła: komunikat znika, STATUS zielony
  const rus = T(3, 'drukarka') + 0.06 // etykiety znowu jadą
  const wra = miedzy(T(4, 'wraca'))
  const pow = T(4, 'powietrze')
  const wol = T(4, 'wolne')
  const doo = T(4, 'dookoła')
  const pdk = T(4, 'podkładaj')
  const mie = T(4, 'miękkiego')
  const czt = T(5, 'czterdzieści')
  const C40 = czt + 0.3
  const RYS = wra + 0.1 // obrys wolnego miejsca rysuje się od przodu, ciasno przy drukarce
  const ROZ = wol - 0.2 // i rozsuwa na boki
  const KAR = pdk - 0.12 // schemat podkładki
  const ZW = s5 - 0.42 // obrys zwija się przed termometrem
  const k4: Kl[] = [
    { t: RUSZ - 0.1, az: 2, el: 6, d: 44, cel: [-6.4, 28.2, 20], fov: 28 },
    { t: ZIM + 0.1, az: 8, el: 7, d: 42 + W, cel: [-4.6 + P, 27.8, 20], fov: 28 },
    { t: rus + 0.38, az: 19, el: 10, d: 90 + W, cel: [-0.6 + P, 27.4, 13], fov: 28 },
    { t: s4 + 0.1, az: 25, el: 21, d: 152 * F, cel: [P, 23, 0], fov: 28 },
    { t: wra + 0.3, az: 22, el: 28, d: 166 * F, cel: [P, 21.5, 0], fov: 28 },
    { t: doo + 0.1, az: -12, el: 34, d: 206 * F, cel: [P, 17, 4], fov: 28 },
    { t: KAR + 0.3, az: -24, el: 13, d: 160 * F, cel: [15 * F + P, 17, 0], fov: 28 },
    { t: ZW - 0.1, az: -25, el: 9, d: 152 * F, cel: [16 * F + P, 18, 0], fov: 28 },
    { t: s5 + 0.4, az: -15, el: 5, d: 142 * F, cel: [20 * F + P, 20, 0], fov: 28 },
    { t: czt, az: -10, el: 5, d: 140 * F, cel: [20 * F + P, 20, 0], fov: 28 },
    { t: s6 + 0.3, az: -6, el: 5, d: 137 * F, cel: [20 * F + P, 20, 0], fov: 28 },
  ]
  const ST = (t: number) => Math.round(lerp(18, 40, k(t, s5 + 0.3, C40, IO)))
  const naSkali = (st: number) => 0.13 + 0.0125 * st
  /** odstęp obrysu od drukarki: ciasno, kiedy komunikat wraca; szeroko od „wolne miejsce” */
  const mS = (t: number) => lerp(1.6, 15, k(t, ROZ, doo + 0.3, IO))
  const ileS = (t: number) => k(t, RYS, RYS + 0.7, IO) * (1 - k(t, ZW, s5 + 0.25, IO))
  const strzS = (t: number) => k(t, ROZ + 0.05, doo + 0.35, OUT) * (1 - k(t, ZW - 0.2, s5, IO))
  B.ujecie({
    od: RUSZ,
    sc: wDol(RUSZ, 0.36),
    poza: (d, t) => {
      const gorac = t > wra && t < miedzy(s5)
      const zimno = t > ZIM && !gorac
      panel(d, zimno ? OK : GOR)
      d.pokaz(zimno ? DOM : ALERT)
      const p = 10 + bieg(t, rus - 0.04, wra - 0.04, 13)
      d.barwiaca({ posuw: p })
      d.etykiety({ posuw: p, wystaje: Math.min(13, 2.7 + p - 10), druk: 'druk', ugiecie: 0.85 })
      strefa(d, mS(t), ileS(t), strzS(t))
      const c = lot(t, k4)
      if (t < s5 + 0.1) {
        // ciepło rośnie, gdy komunikat wraca i jest ciasno; opada, gdy obrys się rozsuwa
        const h = lerp(0.08, 0.86, k(t, wra - 0.06, pow, IO)) * (1 - 0.72 * k(t, ROZ, KAR + 0.2, IO))
        cieplo(d, lerp(h, naSkali(18), k(t, s5 - 0.35, s5 + 0.1, IO)), { pom: 0.22 * k(h, 0.62, 0.83, (x) => x), szer: lerp(0.4, 0.004, k(t, s5 - 0.5, s5 + 0.1)), gor: miesz(ZOLTE, '#FBE6A6', k(t, s5 - 0.4, s5 + 0.1)) })
      } else {
        const st = lerp(18, 40, k(t, s5 + 0.3, C40, IO))
        cieplo(d, naSkali(st), { szer: 0.004, gor: miesz('#FBE6A6', ZOLTE, k(st, 18, 40, (x) => x)), linia: 0.004 * k(t, s5, s5 + 0.2) * (1 + 0.8 * Math.abs(drga(t, C40, 4, 5))) })
      }
      return { kadr: c, ust: zalane(BLEKIT, { ...cien(c), cienR: Math.max(cien(c).cienR ?? 40, t > s4 - 0.2 ? 50 * F : 0) }) }
    },
  })
  B.napis('ruszy sama', T(3, 'sama') - 0.06, s4 + 0.1)
  B.napis('komunikat wraca', wra - 0.06, ROZ - 0.1)
  B.napis('wolne miejsce dookoła', ROZ + 0.02, KAR - 0.18)
  B.napis('nic miękkiego pod spodem', KAR, s5 - 0.1, { x: 1390 })
  B.N.push({ od: KAR, doo: s5 - 0.06, el: (t) => <Podkladka t={t} od={KAR} a={KAR + 0.42} b={mie - 0.02} doo={s5 - 0.06} x={1430} y={590} /> })
  B.dz('szum', RUSZ + 0.1, 0.5)
  B.dz('uderzenie', RUSZ + 0.3, 0.6)
  B.dz('lampka', ZIM, 0.9)
  B.dz('druk', rus, 0.45, { dl: wra - rus - 0.06 })
  B.dz('lampka', wra, 0.9)
  B.dz('powietrze', ROZ + 0.1, 0.6)
  B.dz('wysun', doo, 0.5)
  B.dz('wysun', KAR + 0.55, 0.6)
  B.dz('uderzenie', mie + 0.1, 0.6)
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
  const MENU = T(6, 'wybierz') - 0.12
  const k6: Kl[] = [
    { t: s6 - 0.1, az: -8, el: 14, d: 45 + W * 1.2, cel: [XE, 23.4 - W * 0.2, 21.4], fov: 28 },
    { t: zwo, az: 4, el: 12, d: 41 + W * 1.2, cel: [XE, 24 - W * 0.2, 21.4], fov: 28 },
    { t: MENU + 0.4, az: 20, el: 10, d: 44 + W * 1.2, cel: [XE, 23.6 - W * 0.2, 21.4], fov: 28 },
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
      const p = 20 + droga(t, s6 - 0.2, zwo + 0.1, 0.5, 38, 5)
      d.barwiaca({ posuw: p })
      d.etykiety({ posuw: p, wystaje: 13, druk: 'druk', ugiecie: 0.85 })
      cieplo(d, lerp(0.72, 0.2, k(t, zwo + 0.1, MENU + 0.2, IO)), { pom: 0.24 * (1 - k(t, zwo, zwo + 0.5)) })
      const c = lot(t, k6)
      return { kadr: c, ust: zalane(ZOLTE, cien(c)) }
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
  // ═════ 6–7. Menu › Print › Print Quality › Print Speed, potem Darkness; obok cały czas widać skutek ═════
  const wyb = T(6, 'wybierz')
  const pri = T(6, 'druk', 2)
  const jak = T(6, 'jakość')
  const pre = T(6, 'prędkość')
  const mni = T(6, 'mniejszą')
  const dar = T(7, 'zaczernienie')
  const ust = T(7, 'ustaw')
  const naj = T(7, 'najniższe')
  const PLUS = miedzy(T(7, 'druk') + 0.1)
  const V = [8, 7, 6, 5]
  const VK = [0, 1, 2].map((i) => miedzy(mni - 0.1 + i * 0.26))
  const DK = [0, 1, 2, 3].map((i) => miedzy(ust + 0.1 + i * 0.26))
  const D = [20, 18, 16, 14, 12]
  const ktory = (t: number, K: number[]) => K.filter((a) => t >= a).length
  const nac = (t: number, K: number[]) => K.some((a) => t >= a && t < a + 0.15)
  const DIODA = s8 - 0.52 // zbliżenie diody jeszcze przed zielonym
  const lista: StanEkranu = { e: 'lista', karta: 2, nag: 'Print', poz: LISTA_JAKOSC({ predkosc: '8.0' }) }
  const lista2: StanEkranu = { e: 'lista', karta: 2, nag: 'Print', poz: LISTA_JAKOSC({ predkosc: '5.0' }) }
  lotMenu(
    B,
    [
      { od: MENU + 0.02, e: DOM, tr: wyb + 0.12, traf: true, r: R_EK(KAFEL[1] + 60) },
      { od: pri + 0.02, e: { e: 'druk' }, tr: jak, traf: 0, r: R_EK(WIERSZ(0)[1] + 38) },
      { od: jak + 0.3, e: lista, tr: pre, traf: 2, r: R_LISTA(2) },
      { od: pre + 0.3, e: (t) => ({ e: 'liczba', karta: 2, nag: 'Print', nazwa: 'Print Speed', v: V[ktory(t, VK)], min: 2, max: H.z620 ? 12 : 14, d: 1, traf: nac(t, VK) ? -1 : undefined }) },
      { od: s7 + 0.1, e: lista2, tr: dar, traf: 1, r: R_LISTA(1) },
      { od: dar + 0.26, e: (t) => ({ e: 'liczba', karta: 2, nag: 'Print', nazwa: 'Darkness', v: t >= PLUS ? 14 : D[ktory(t, DK)], min: 0, max: 30, d: 1, traf: nac(t, [PLUS]) ? 1 : nac(t, DK) ? -1 : undefined }) },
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
  B.sciezka([['Menu', MENU + 0.1], ['Print', pri - 0.06], ['Print Quality', jak - 0.06], ['Print Speed', pre - 0.06]], mni - 0.16)
  B.napis('mniejsza liczba', mni - 0.1, s7 - 0.06)
  B.sciezka([['Print Quality', s7 + 0.16], ['Darkness', dar - 0.06]], ust - 0.1)
  B.napis('jak najniższe', naj - 0.2, PLUS - 0.16)
  B.napis('druk ma być wyraźny', PLUS - 0.06, DIODA - 0.06)
  B.dz('szum', MENU + 0.1, 0.4)
  for (const a of [...VK, ...DK, PLUS]) B.dz('klik', a, 0.55)

  // ═════ 8. Na starcie sceny (mocne wejście muzyki) STATUS robi się zielony i zalewa kadr; GOTOWE ═════
  const ZG = miedzy(s8 + 0.02)
  const KON = s9 - 0.04
  const L0 = LED(0)
  const zie = T(8, 'zielony')
  const dal = T(8, 'drukuj') - 0.08
  const wr9 = T(9, 'wraca')
  const ZOL = miedzy(wr9 - 0.08) // komunikat wraca
  const SLO = ZG + 0.46
  const k8: Kl[] = [
    { t: DIODA - 0.1, az: -14, el: 5, d: 12, cel: [L0[0] + 1.8, L0[1] - 0.6, L0[2]], fov: 27 },
    { t: ZG - 0.05, az: -5, el: 5, d: 14, cel: [L0[0] + 2.0, L0[1] - 0.8, L0[2]], fov: 27 },
    { t: ZG + 0.52, az: 10, el: 6, d: 119 * F, cel: [P, 25.6, 0], fov: 28 },
    { t: KON + 0.08, az: 3, el: 6, d: 114 * F, cel: [P, 25.6, 0], fov: 28 },
    { t: ZOL - 0.02, az: -8, el: 4, d: 25, cel: EK(), fov: 27 },
    { t: s9 + 1.7, az: 0, el: 3, d: 21, cel: EK(), fov: 27 },
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(KON - 0.9, k8, { dryf: 0 }), szer: 0.74 })
  const p8 = (d: Drukarka, t: number) => {
    const c = lot(t, k8)
    const zle = t < ZG || t > ZOL
    panel(d, zle ? GOR : OK)
    d.pokaz(zle ? ALERT : DOM)
    const p = bieg(t, dal, KON, 13)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: Math.min(14, 0.6 + p), druk: 'druk', ugiecie: 0.85 })
    return c
  }
  B.ujecie({
    od: DIODA,
    sc: wDol(DIODA),
    poza: (d, t) => {
      const c = p8(d, t)
      cieplo(d, 0.04, {})
      return { kadr: c, ust: zalane(BLEKIT, cien(c)) }
    },
  })
  B.ujecie({
    od: ZG - 0.02,
    krag: { p: L0, dl: 0.4 },
    poza: (d, t) => {
      const c = p8(d, t)
      s8w(d, c, oknoSlowa(t, SLO, KON), '#FFFFFF', { dy: -0.9 * (1 - k(t, SLO, SLO + 0.26, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, cien(c)) }
    },
  })
  B.podpis('STATUS', H.LEDbok, zie - 0.04, KON - 0.12, -330, 70)
  B.dz('szum', DIODA + 0.1, 0.4)
  B.dz('lampka', ZG, 1)
  B.dz('uderzenie', SLO + 0.04, 1)
  B.dz('dotyk', zie, 0.4)
  B.dz('druk', dal, 0.4, { dl: KON - dal })

  // ═════ 9. Komunikat wraca, a głowica jest zimna ═════
  const zgl = T(9, 'zgłoś')
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  B.ujecie({
    od: ZOL - 0.02,
    krag: { p: L0, dl: 0.36 },
    poza: (d, t) => {
      const c = p8(d, t)
      cieplo(d, 1, { pom: 0.2 })
      return { kadr: c, ust: zalane(ZOLTE, cien(c)) }
    },
  })
  B.dz('szum', KON + 0.2, 0.4)
  B.dz('lampka', ZOL, 1)
  const NZ = T(9, 'głowica') - 0.06
  const kz: Kl[] = [
    { t: NZ - 0.2, az: 20, el: -20, d: 42 * FG, cel: pas(0.4, -1.8), fov: 28 },
    { t: zgl + 0.4, az: 0, el: -24, d: 30 * FG, cel: pas(-0.1, -1.2), fov: 28 },
  ]
  B.ujecie({
    od: NZ - 0.1,
    sc: wDol(NZ - 0.1),
    poza: (d, t) => {
      odSpodu(d)
      cieplo(d, 0, { zim: miesz(BLEKIT, MROZ, k(t, NZ, NZ + 0.8)) })
      const c = lot(t, kz)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.napis('głowica jest chłodna', NZ + 0.2, zgl - 0.14)
  B.dz('szum', NZ, 0.45)
  scenaKoncowa(B, { ...q, p: PAS })
  return q
}

export const Zt610HeadOverTemp = utworzFilm('ZT610', goraco)
export const Zt620HeadOverTemp = utworzFilm('ZT620', goraco)
