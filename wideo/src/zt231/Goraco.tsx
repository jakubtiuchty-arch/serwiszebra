import React from 'react'
import * as THREE from 'three'
import type { V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { IOQ, bieg, jasno, lot, type Kl } from './Film'
import type { StanEkranu } from './ekrany'
import type { Drukarka } from './model'
import { R_LISTA, ZIEL, ZOLTE, bl, cien, haslo, lotMenu, miesz, oknoSlowa, panel, samaGlowica, scenaKoncowa, tylkoPustka, utworzFilm, wBok, zalane, type Budowa, type Koniec, type St } from './Zestaw'

// „Head Over Temp” (ZT231) i żółty STATUS (ZT111): głowica jest za gorąca.
// Motyw: kadr jest termometrem. Ciepło stoi w nim poziomymi warstwami od błękitu po pomarańcz, podnosi się i opada.
// Gdy robi się goręcej, nowa scena wchodzi od dołu; gdy chłodniej, od góry.

const BLEKIT = '#BFDCEB'
const MROZ = '#8CBEDC'
const POMAR = '#EF8A1B'
/** pasek grzejny podniesionej głowicy (świat) */
const PAS: V3 = [2.7, 16.48, 16.14]

// ───────────────────────── własne dodatki do modelu ─────────────────────────

type Pudlo = { g: THREE.Group; baza: V3 }
type Dodane = { tlo: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; zar: THREE.ShaderMaterial; zarG: THREE.Group; pudla: Pudlo[] }
const DODANE = new WeakMap<Drukarka, Dodane>()
const lin = (c: string) => new THREE.Color(c)
const dodane = (d: Drukarka): Dodane => {
  const j = DODANE.get(d)
  if (j) return j
  // tło w warstwach: rysowane jako pierwsze, we współrzędnych kadru; cień na podłodze kładzie się na nim normalnie
  const tlo = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { uP: { value: [0, 0, 0, 0, 0] }, uK: { value: Array.from({ length: 6 }, () => new THREE.Color()) }, uL: { value: new THREE.Vector2(-1, 0) }, uLk: { value: lin(TUSZ) } },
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
  // temperatura paska grzejnego: te same warstwy, najgorętsza biegnie wzdłuż linii punktów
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
  for (const [z0, y0, z1, y1, v0, v1] of [[18.0, 12.69, 17.0, 12.435, 0, 0.5], [17.0, 12.435, 16.1, 12.62, 0.5, 1]]) {
    const g = new THREE.BufferGeometry()
    const e = 0.028
    const [a, b] = [(y: number) => y - 12.75 - e, (z: number) => z - 8.6]
    g.setAttribute('position', new THREE.Float32BufferAttribute([-3.45, a(y0), b(z0), 8.85, a(y0), b(z0), -3.45, a(y1), b(z1), 8.85, a(y1), b(z1)], 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, v0, 1, v0, 0, v1, 1, v1], 2))
    g.setIndex([0, 2, 1, 1, 2, 3])
    const m = new THREE.Mesh(g, zar)
    m.renderOrder = 3
    zarG.add(m)
  }
  d.glowica.add(zarG)
  // ciasny kąt: ściana z tyłu, kartony po bokach, ryzy papieru pod spodem
  const mat = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.86 })
  const bryla = (g: THREE.Group, w: V3, p: V3, m: THREE.Material) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(...w), m)
    s.position.set(...p)
    s.castShadow = s.receiveShadow = true
    g.add(s)
  }
  const pudlo = (baza: V3, f: (g: THREE.Group) => void): Pudlo => {
    const g = new THREE.Group()
    f(g)
    d.g.add(g)
    return { g, baza }
  }
  const karton = mat('#C7A27A')
  const tasma = mat('#DDC19B')
  const kart = (w: V3) => (g: THREE.Group) => {
    bryla(g, w, [0, w[1] / 2, 0], karton)
    bryla(g, [w[0] + 0.08, w[1] + 0.08, 5], [0, w[1] / 2, 0], tasma)
  }
  const sciana = mat('#C2CCD2')
  const ryza = [mat('#F6F6F2'), mat('#DCE2E5')]
  const pudla = [
    pudlo([0, 0, -26], (g) => bryla(g, [92, 46, 3], [0, 23, 0], sciana)),
    pudlo([-25.5, 0, -1], kart([24, 30, 34])),
    pudlo([25.5, 0, -2], kart([24, 35, 32])),
    pudlo([0, 0, 0], (g) => {
      for (let i = 0; i < 5; i++) bryla(g, [30, 0.96, 44.6], [0.5 * Math.sin(i * 2.3), 0.5 + i, 0.5 * Math.cos(i * 3.1)], ryza[i % 2])
    }),
  ]
  const n: Dodane = { tlo, zar, zarG, pudla }
  const zeruj = () => {
    tlo.visible = zarG.visible = false
    tlo.material.uniforms.uL.value.set(-1, 0)
    for (const p of pudla) p.g.visible = false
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
export const pasek = (d: Drukarka, q: number) => {
  const { zar, zarG } = dodane(d)
  zarG.visible = q > 0.05
  zar.uniforms.q.value = q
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
/** znak obok płytki napisu: trójkąt ostrzeżenia, pauza albo układ scalony; x = środek znaku */
const Znaczek: React.FC<{ t: number; od: number; doo: number; x: number; r: 'uwaga' | 'pauza' | 'uklad' }> = ({ t, od, doo, x, r }) => {
  const s = k(t, od, od + 0.2, OUT) * (1 + 0.1 * drga(t, od + 0.12, 5, 7))
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, doo - 0.12, doo) }}>
      <g transform={`translate(${x} 124) scale(${s})`}>
        {r === 'uwaga' ? (
          <>
            <path d="M0 -50L58 46H-58Z" fill={TUSZ} stroke={TUSZ} strokeWidth={14} strokeLinejoin="round" />
            <path d="M0 -22V14M0 30V31" stroke={ZOLTE} strokeWidth={13} strokeLinecap="round" />
          </>
        ) : r === 'uklad' ? (
          <>
            <rect x={-52} y={-52} width={104} height={104} rx={20} fill={TUSZ} />
            <g fill="none" stroke={ZOLTE} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
              <rect x={-21} y={-21} width={42} height={42} rx={5} />
              {[-11, 0, 11].map((a) => (
                <path key={a} d={`M${a} -21V-34M${a} 21V34M-21 ${a}H-34M21 ${a}H34`} />
              ))}
            </g>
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
  const z = H.z111
  const { LED } = H
  const S = (n: number) => B.S(n)
  const [s2, s3, s4, s5, s6] = [2, 3, 4, 5, 6].map(S)
  /** widok głowicy od spodu: światło z przodu, bez podłogi */
  const spod = { ...jasno({ podloga: false, cienR: 12, cienCel: PAS, klucz: [8, 18, 46] as V3, niebo: 1.2, otoczenie: 0.55 }) }

  // ═════ 1–2a. Szybki druk, warstwy rosną, nagłe zatrzymanie; potem komunikat albo dioda. Jedno ujęcie ═════
  const STOP = T(1, 'stanęła') + 0.06
  const PELNE = T(1, 'świeci') - 0.02
  const glo = T(2, 'głowica')
  const gor = T(2, 'gorąca')
  const NUR = glo - 0.16
  const k1: Kl[] = [
    { t: 0, az: 46, el: 9, d: 15, cel: [3.4, 12.2, 19.4], fov: 34 },
    { t: 0.9, az: 34, el: 7, d: 22, cel: [2.6, 12.4, 19], fov: 32 },
    { t: STOP, az: 12, el: 5, d: 88, cel: [0, 19, 4], fov: 28 },
    { t: PELNE, az: 3, el: 5, d: 107, cel: [0, 23.4, 0], fov: 28 },
    { t: s2 - 0.1, az: -2, el: 5, d: 104, cel: [0, 23.4, 0], fov: 28 },
    ...(z
      ? ([
          { t: T(2, 'żółty') + 0.1, az: -8, el: 4, d: 13, cel: [-9.7, 25.1, 20.5], fov: 27 },
          { t: NUR + 0.4, az: 4, el: 4, d: 12, cel: [-9.9, 25.1, 20.5], fov: 27 },
        ] as Kl[])
      : ([
          { t: T(2, 'head') - 0.1, az: -9, el: 4, d: 25, cel: [-8.2, 19.8, 21], fov: 27 },
          { t: NUR + 0.4, az: 3, el: 4, d: 22, cel: [-8.3, 19.8, 21], fov: 27 },
        ] as Kl[])),
  ]
  const s1 = haslo({ tx: 'ZA GORĄCO', ref: lot(PELNE + 0.4, k1, { dryf: 0 }), szer: 0.78 })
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
  if (z) B.podpis('tylko STATUS', LED(0), T(2, 'status') - 0.06, NUR - 0.06, -400, -40)
  else B.dz('dotyk', T(2, 'head'), 0.6)

  // ═════ 2b–3a. Głowica od spodu: gorący pasek stygnie razem z kadrem ═════
  const prz = T(2, 'przerwę')
  const dot = T(3, 'dotykaj')
  const moze = T(3, 'może')
  const ost = T(3, 'ostygnie')
  const dru = T(3, 'drukarka')
  const rus = T(3, 'ruszy')
  const SPAD = dru - 0.2
  const k2: Kl[] = [
    { t: NUR - 0.1, az: 26, el: -20, d: 40, cel: [2.6, 16.6, 15.6], fov: 28 },
    { t: gor + 0.15, az: 10, el: -27, d: 19, cel: [2.6, 15.8, 16], fov: 28 },
    { t: s3 + 0.1, az: -2, el: -26, d: 22, cel: [2.6, 16.4, 16], fov: 28 },
    { t: ost, az: -16, el: -22, d: 27, cel: [2.6, 17, 15.6], fov: 28 },
    { t: SPAD + 0.5, az: -20, el: -20, d: 30, cel: [2.6, 17, 15.4], fov: 28 },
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
  B.podpis('za gorąca', [5.6, PAS[1], PAS[2]], T(2, 'za') - 0.04, prz - 0.5, 300, 210)
  B.napis('przerwa w druku', prz - 0.34, s3 + 0.2)
  B.N.push({ od: prz - 0.34, doo: s3 + 0.2, el: (t) => <Znaczek t={t} od={prz - 0.34} doo={s3 + 0.2} x={610} r="pauza" /> })
  B.napis('nie dotykaj głowicy', dot - 0.04, moze - 0.1)
  B.napis('może poparzyć', moze - 0.04, ost - 0.08)
  B.N.push({ od: moze - 0.04, doo: ost - 0.08, el: (t) => <Znaczek t={t} od={moze - 0.04} doo={ost - 0.08} x={615} r="uwaga" /> })
  B.dz('szum', NUR + 0.1, 0.5)
  B.dz('syk', s3 + 0.35, 0.6)
  B.dz('lampka', moze, 0.5)
  B.dz('syk', ost - 0.1, 0.35)

  // ═════ 3b–5. Drukarka sama rusza; robi się ciasno i gorąco; robi się miejsce; termometr. Jedno ujęcie ═════
  const sam = T(3, 'sama')
  const wra = T(4, 'wraca')
  const zos = T(4, 'zostaw')
  const kaz = T(4, 'każdej')
  const nic = T(4, 'nic')
  const pod = T(4, 'pod')
  const czt = T(5, 'czterdzieści')
  const C40 = czt + 0.3
  // chwile, w których przedmioty przyjeżdżają i odjeżdżają: ściana, lewy i prawy karton, papier pod spodem
  const WJ = [s4 + 0.1, s4 + 0.26, s4 + 0.42, s4 + 0.62]
  const OD = [kaz + 0.02, zos + 0.02, zos + 0.5, pod + 0.02]
  const k3: Kl[] = [
    { t: SPAD - 0.1, az: 10, el: 7, d: 66, cel: [0, 15.6, 8], fov: 28 },
    { t: rus, az: 20, el: 11, d: 54, cel: [0.6, 13.6, 12], fov: 28 },
    { t: s4 + 0.1, az: 27, el: 15, d: 116, cel: [0, 14, 0], fov: 28 },
    { t: wra + 0.3, az: 24, el: 15, d: 128, cel: [0, 15.4, 0], fov: 28 },
    { t: kaz, az: -14, el: 16, d: 132, cel: [0, 15.4, 0], fov: 28 },
    { t: s5 - 0.1, az: -20, el: 9, d: 112, cel: [3, 15, 0], fov: 28 },
    { t: s5 + 0.5, az: -13, el: 6, d: 112, cel: [14.5, 15, 0], fov: 28 },
    { t: czt, az: -9, el: 5, d: 110, cel: [14.5, 15, 0], fov: 28 },
    { t: s6 + 0.3, az: -6, el: 5, d: 108, cel: [14.5, 15, 0], fov: 28 },
  ]
  const ile = (t: number, i: number) => k(t, WJ[i] - 0.1, WJ[i] + 0.2, OUT) * (1 - k(t, OD[i], OD[i] + 0.5, IN))
  const ST = (t: number) => Math.round(lerp(18, 40, k(t, s5 + 0.3, C40, IO)))
  const naSkali = (st: number) => 0.13 + 0.0125 * st
  const p3 = (d: Drukarka, t: number) => {
    const gorac = t > wra - 0.04 && t < OD[3]
    const zimno = t > sam - 0.1 && !gorac
    panel(d, zimno ? OK : GOR)
    d.pokaz(zimno ? DOM : ALERT)
    const p = 10 + bieg(t, rus - 0.02, s4 + 0.14, 13)
    d.etykiety({ posuw: p, wystaje: Math.min(14, 2.7 + p - 10), druk: 'druk', ugiecie: 0.85 })
    // papier pod spodem podnosi drukarkę; kiedy znika, drukarka siada na podłodze
    const y = 5.05 * k(t, WJ[3] - 0.22, WJ[3] - 0.02, OUT) * (1 - k(t, OD[3] + 0.2, OD[3] + 0.42, IN)) + 0.22 * Math.abs(drga(t, OD[3] + 0.42, 5, 8))
    d.g.position.y = y
    dodane(d).pudla.forEach(({ g, baza }, i) => {
      const x = ile(t, i)
      g.visible = t > WJ[i] - 0.1 && t < OD[i] + 0.5
      const u = 1 - x
      const s = i === 0 ? [0, 0, -90 * u] : i === 1 ? [-80 * u, 0, 0] : i === 2 ? [80 * u, 0, 0] : [t > OD[3] ? 90 * u : -90 * u, 0, 0]
      g.position.set(baza[0] + s[0], baza[1] + s[1] - y, baza[2] + s[2])
    })
    const c = lot(t, k3)
    if (t < s5 + 0.1) {
      const h = 0.03 + 0.2 * (ile(t, 0) + ile(t, 1) + ile(t, 2) + ile(t, 3)) * k(t, WJ[0], wra + 0.2)
      cieplo(d, lerp(h, naSkali(18), k(t, s5 - 0.35, s5 + 0.1, IO)), { pom: 0.22 * k(h, 0.62, 0.83, (x) => x), szer: lerp(0.4, 0.004, k(t, s5 - 0.5, s5 + 0.1)), gor: miesz(ZOLTE, '#FBE6A6', k(t, s5 - 0.4, s5 + 0.1)) })
    } else {
      const st = lerp(18, 40, k(t, s5 + 0.3, C40, IO))
      cieplo(d, naSkali(st), { szer: 0.004, gor: miesz('#FBE6A6', ZOLTE, k(st, 18, 40, (x) => x)), linia: 0.004 * k(t, s5, s5 + 0.2) * (1 + 0.8 * Math.abs(drga(t, C40, 4, 5))) })
    }
    return { kadr: c, ust: zalane(BLEKIT, { ...cien(c), cienR: Math.max(cien(c).cienR ?? 40, t > s4 - 0.2 ? 46 : 0), cien: 0.3 }) }
  }
  B.ujecie({ od: SPAD, sc: wDol(SPAD), poza: p3 })
  B.napis('ruszy sama', sam - 0.06, s4 - 0.06)
  B.napis('wolne miejsce z każdej strony', zos - 0.04, nic - 0.06)
  B.napis('nic pod drukarką', nic, s5 - 0.1)
  B.dz('szum', SPAD + 0.1, 0.4)
  B.dz('lampka', sam - 0.1, 0.9)
  B.dz('druk', rus, 0.45, { dl: s4 - rus })
  WJ.forEach((a, i) => B.dz(i === 3 ? 'prasa' : 'uderzenie', a + 0.04, i === 3 ? 0.8 : 0.55))
  B.dz('lampka', wra, 0.9)
  OD.forEach((a) => B.dz('wysun', a + 0.22, 0.6))
  B.dz('uderzenie', OD[3] + 0.42, 0.9)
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
  const MENU = (z ? T(6, 'prędkość') : T(6, 'menu')) - 0.12
  const k6: Kl[] = [
    { t: s6 - 0.1, az: -24, el: 30, d: 26, cel: [1.6, 11.4, 20.4], fov: 30 },
    { t: zwo, az: -12, el: 26, d: 24, cel: [1.8, 11.4, 20.6], fov: 30 },
    { t: MENU + 0.4, az: 8, el: 20, d: 27, cel: [2, 12, 20.4], fov: 30 },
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

  const ZN = z ? 7 : 8 // scena „STATUS znowu jest zielony”
  const s8 = S(ZN)
  /** pionowa wstęga etykiet obok ekranu: jedzie tak szybko, jak ustawiono, i pokazuje, jak mocny jest druk */
  const wstega = (d: Drukarka, x0: number, yG: number, zz: number, posuw: number, moc: number, dl = 34) => {
    const s = d.tasmy[0]
    s.ustaw(0, dl, (q) => [zz, yG - q], x0, posuw, 'druk')
    s.gestosc({ od: -1e5, l: moc, p: moc })
  }
  if (z) {
    // ═════ ZT111: prędkość i temperatura w ustawieniach sterownika ═════
    const tem = T(6, 'temperaturę')
    const zmi = T(6, 'zmienisz')
    const ust = T(6, 'ustawieniach')
    const V = ['6 cali/s', '4 cale/s', '3 cale/s', '2 cale/s']
    const D = ['0', '-1', '-2']
    const krok = (t: number, a: number, n: number, co = 0.2) => Math.max(0, Math.min(n, Math.floor((t - a) / co) + 1))
    const kM: Kl[] = [
      { t: MENU - 0.1, az: 13, el: 6, d: 112, cel: [4.5, 21, 0], fov: 28, dy: 0.075 },
      { t: tem, az: 4, el: 4, d: 95, cel: [4.5, 21.5, 0], fov: 28, dy: 0.075 },
      { t: s8 + 0.3, az: -6, el: 4, d: 98, cel: [4.5, 21.5, 0], fov: 28, dy: 0.075 },
    ]
    B.ujecie({
      od: MENU,
      sc: wGore(MENU),
      poza: (d, t) => {
        tylkoPustka(d)
        const a = krok(t, MENU + 0.36, 3, 0.12)
        const b = krok(t, zmi, 2, 0.3)
        d.op.pokazMonitor([-8, 0, 0], 0.12, { tyt: 'Ustawienia sterownika', w: [['Prędkość (Speed)', V[a]], ['Temperatura druku (Darkness)', D[b]]], traf: t < tem + 0.1 ? 0 : t < ust + 0.5 ? 1 : undefined })
        wstega(d, 25.5, 56, 2, droga(t, MENU - 0.2, MENU + 0.5, 0.6, 36, 6), 1, 62)
        cieplo(d, lerp(lerp(0.62, 0.34, k(t, MENU + 0.5, tem, IO)), 0.06, k(t, zmi, s8 - 0.3, IO)), {})
        return { kadr: lot(t, kM), ust: zalane(BLEKIT, { podloga: false, klucz: [-14, 34, 44], cienCel: [4, 20, 0], cienR: 40 }) }
      },
    })
    B.napis('prędkość w dół', MENU + 0.16, tem - 0.12, { x: 760 })
    B.napis('temperatura druku w dół', tem - 0.02, ust - 0.5, { x: 760 })
    B.napis('w ustawieniach sterownika', ust - 0.3, s8 - 0.1, { x: 760 })
    for (let i = 0; i < 3; i++) B.dz('klik', MENU + 0.36 + i * 0.12, 0.5)
    for (let i = 0; i < 2; i++) B.dz('klik', zmi + i * 0.3, 0.6)
    B.dz('wysun', MENU + 0.2, 0.5)
  } else {
    // ═════ ZT231: Print Speed, potem Darkness; obok cały czas widać skutek ═════
    const kla = T(6, 'druku')
    const spi = T(6, 'druku', 2)
    const mni = T(6, 'mniejszą')
    const s7 = S(7)
    const dar = T(7, 'zaczernienie')
    const ust = T(7, 'ustaw')
    const PLUS = T(7, 'druk') + 0.1
    const V = [8, 6, 5, 4, 3]
    const VK = [0, 1, 2, 3].map((i) => mni - 0.1 + i * 0.22)
    const DK = [0, 1, 2, 3].map((i) => ust + 0.12 + i * 0.26)
    const D = [24, 21, 18, 15, 12]
    const ktory = (t: number, K: number[]) => K.filter((a) => t >= a).length
    const nac = (t: number, K: number[]) => K.some((a) => t >= a - 0.02 && t < a + 0.1)
    const lista: StanEkranu = { e: 'lista', karta: 2, nag: 'Print', poz: [['Print Quality', 0], ['Darkness', 1, '24.0'], ['Print Speed', 1, '8.0'], ['Print Type', 1, 'Thermal Transfer'], ['Label Position', 0], ['Sensors', 0], ['Print Station', 0]] }
    const lista2: StanEkranu = { ...lista, poz: lista.poz.map((p) => (p[0] === 'Print Speed' ? [p[0], p[1], '3.0'] : p)) }
    lotMenu(
      B,
      [
        { od: MENU + 0.02, e: { e: 'menu' }, tr: kla, traf: 0, r: R_LISTA(0) },
        { od: kla + 0.28, e: lista, tr: spi, traf: 2, r: R_LISTA(2) },
        { od: spi + 0.26, e: (t) => ({ e: 'liczba', karta: 2, nag: 'Print', nazwa: 'Print Speed', v: V[ktory(t, VK)], min: 2, max: 14, d: 1, traf: nac(t, VK) ? -1 : undefined }) },
        { od: s7 + 0.1, e: lista2, tr: dar, traf: 1, r: R_LISTA(1) },
        { od: dar + 0.26, e: (t) => ({ e: 'liczba', karta: 2, nag: 'Print', nazwa: 'Darkness', v: t >= PLUS ? 15 : D[ktory(t, DK)], min: 0, max: 30, d: 1, traf: t >= PLUS - 0.02 && t < PLUS + 0.1 ? 1 : nac(t, DK) ? -1 : undefined }) },
      ],
      s8 + 0.5
    )
    const u = B.U[B.U.length - 1]
    const p0 = u.poza
    u.sc = wGore(MENU)
    u.poza = (d, t) => {
      const r = p0(d, t)
      const jasn = t >= DK[3] && t < PLUS ? 0.42 : 1
      wstega(d, 22, 80, 0, droga(t, MENU - 0.2, VK[0], 0.8, 36, 6), jasn)
      cieplo(d, lerp(lerp(0.62, 0.36, k(t, VK[0], VK[3] + 0.4, IO)), 0.04, k(t, DK[0], PLUS + 0.2, IO)), {})
      // ekran niżej i dalej: ścieżka i napisy stoją nad nim, wstęga etykiet zostaje z prawej
      const c = wBok(r.kadr, -0.15)
      const o = c.poz.map((v, i) => c.cel[i] + (v - c.cel[i]) * 1.08) as V3
      return { kadr: { ...c, poz: o, dy: 0.085 }, ust: { ...r.ust, tlo: BLEKIT } }
    }
    B.sciezka([['Menu', MENU + 0.1], ['Print', T(6, 'druk') - 0.06], ['Print Quality', T(6, 'jakość') - 0.06], ['Print Speed', T(6, 'prędkość') - 0.06]], mni - 0.16)
    B.napis('mniejsza liczba', mni - 0.1, s7 - 0.06)
    B.sciezka([['Print Quality', T(7, 'sprawdź')], ['Darkness', dar - 0.06]], ust - 0.1)
    B.napis('najniższa, przy której druk jest wyraźny', T(7, 'najniższą') - 0.06, s8 - 0.06, { rozm: 54 })
    for (const a of [...VK, ...DK, PLUS]) B.dz('klik', a, 0.55)
    B.dz('wysun', MENU + 0.2, 0.5)
  }

  // ═════ STATUS zielony: GOTOWE ═════
  const zie = T(ZN, 'zielony')
  const s9 = S(ZN + 1)
  const ZG = zie - 0.08
  const k8: Kl[] = [
    { t: s8 - 0.1, az: -16, el: 5, d: 10, cel: [-10.1, 25.6, 20.5], fov: 27 },
    { t: ZG, az: -4, el: 5, d: 12, cel: [-9.6, 25.3, 20.5], fov: 27 },
    { t: ZG + 0.62, az: 10, el: 5, d: 104, cel: [0, 22.8, 0], fov: 28 },
    { t: s9 + 0.3, az: 3, el: 5, d: 100, cel: [0, 22.8, 0], fov: 28 },
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(s9 - 0.5, k8, { dryf: 0 }), szer: 0.74 })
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
  B.podpis('STATUS', LED(0), T(ZN, 'status') - 0.04, ZG - 0.1, -420, -40)
  B.dz('szum', s8, 0.4)
  B.dz('lampka', ZG, 1)
  B.dz('uderzenie', ZG + 0.6, 0.9)
  B.dz('druk', ZG + 0.4, 0.35, { dl: s9 - ZG - 0.5 })

  const L = z ? 9 : 9
  const zgl = T(L, 'zgłoś')
  const q = { zgl, ad: T(L, 'serwis'), li: T(L, 'link') }
  const kL = (a: number, b: number): Kl[] => [
    { t: a, az: -12, el: 5, d: z ? 14 : 26, cel: z ? [-9.5, 25, 20.5] : [-8.2, 20, 21], fov: 27 },
    { t: b, az: 5, el: 4, d: z ? 11.6 : 22, cel: z ? [-9.5, 25, 20.5] : [-8.2, 20, 21], fov: 27 },
  ]
  if (z) {
    // ═════ ZT111, scena 8: STATUS miga. Poziom skacze razem z diodą ═════
    const mig = T(8, 'miga')
    const zim = T(8, 'głowica')
    const prg = T(8, 'przegrzewa')
    const uwa = T(8, 'uważaj')
    const g2 = T(8, 'głowica', 2)
    const km = kL(s9 - 0.1, zim + 0.3)
    B.ujecie({
      od: s9 - 0.05,
      sc: wGore(s9 - 0.05),
      poza: (d, t) => {
        const b = bl(t)
        panel(d, b > 0.5 ? GOR : [null, null, null, null, null])
        cieplo(d, 0.08 + 0.7 * b, { szer: 0.3 })
        const c = lot(t, km)
        return { kadr: c, ust: zalane(ZOLTE, cien(c)) }
      },
    })
    B.podpis('STATUS miga', LED(0), T(8, 'status') - 0.04, zim - 0.2, -400, -40)
    B.dz('szum', s9, 0.4)
    for (const x of [35, 36]) B.dz('lampka', x + 0.02, 0.8)
    void mig
    const kz: Kl[] = [
      { t: zim - 0.1, az: 20, el: -22, d: 30, cel: [2.6, 16.8, 15.8], fov: 28 },
      { t: prg + 0.3, az: 4, el: -25, d: 23, cel: [2.6, 16.4, 16], fov: 28 },
    ]
    B.ujecie({
      od: zim - 0.1,
      sc: wDol(zim - 0.1),
      poza: (d, t) => {
        samaGlowica(d)
        cieplo(d, 0, { zim: miesz(BLEKIT, MROZ, k(t, zim, zim + 0.7)) })
        return { kadr: lot(t, kz), ust: spod }
      },
    })
    B.napis('głowica za zimna', zim + 0.1, prg - 0.16)
    B.dz('szum', zim, 0.4)
    const ke: Kl[] = [
      { t: prg - 0.1, az: -92, el: 12, d: 104, cel: [-2, 18.4, 0], fov: 28 },
      { t: uwa, az: -48, el: 9, d: 90, cel: [-1, 18, 0], fov: 28 },
      { t: uwa + 0.5, az: -43, el: 9, d: 88, cel: [-1, 18, 0], fov: 28 },
    ]
    B.ujecie({
      od: prg - 0.1,
      sc: wGore(prg - 0.1),
      poza: (d, t) => {
        panel(d, bl(t) > 0.5 ? GOR : [null, null, null, null, null])
        cieplo(d, lerp(0.3, 0.82, k(t, prg, uwa, IO)), { pom: 0.2 * k(t, prg + 0.5, uwa) })
        const c = lot(t, ke)
        return { kadr: c, ust: zalane(ZOLTE, { ...cien(c), klucz: [-46, 34, 14] }) }
      },
    })
    // elektroniki nie pokazujemy (nie mamy wzoru 1:1): obudowa zostaje zamknięta, a obok napisu stoi znak układu scalonego
    B.napis('przegrzana elektronika', prg + 0.04, uwa - 0.1)
    B.N.push({ od: prg + 0.04, doo: uwa - 0.1, el: (t) => <Znaczek t={t} od={prg + 0.04} doo={uwa - 0.1} x={490} r="uklad" /> })
    B.dz('lampka', prg + 0.1, 0.7)
    const kg: Kl[] = [
      { t: uwa - 0.1, az: -16, el: -24, d: 26, cel: [2.6, 16.6, 16], fov: 28 },
      { t: S(9) + 0.3, az: 8, el: -27, d: 19, cel: [2.6, 16, 16], fov: 28 },
    ]
    B.ujecie({
      od: uwa - 0.06,
      sc: wGore(uwa - 0.06),
      poza: (d, t) => {
        samaGlowica(d)
        const x = k(t, uwa, g2 + 0.5, IO)
        pasek(d, x)
        cieplo(d, lerp(0.6, 0.92, x), { pom: 0.32 * x })
        return { kadr: lot(t, kg), ust: spod }
      },
    })
    B.napis('głowica może być gorąca', g2 - 0.04, S(9) - 0.08)
    B.N.push({ od: g2 - 0.04, doo: S(9) - 0.08, el: (t) => <Znaczek t={t} od={g2 - 0.04} doo={S(9) - 0.08} x={470} r="uwaga" /> })
    B.dz('szum', uwa, 0.4)
    B.dz('lampka', g2, 0.8)
    const k9 = kL(S(9) - 0.1, zgl + 0.3)
    B.ujecie({
      od: S(9) - 0.06,
      sc: wDol(S(9) - 0.06),
      poza: (d, t) => {
        const w = T(9, 'wraca')
        panel(d, t > w - 0.06 ? GOR : OK)
        cieplo(d, lerp(0.06, 0.86, k(t, w - 0.06, w + 0.5, OUT)), { pom: 0.2 * k(t, w, w + 0.5) })
        const c = lot(t, k9)
        return { kadr: c, ust: zalane(ZOLTE, cien(c)) }
      },
    })
    B.dz('lampka', T(9, 'wraca'), 1)
  } else {
    // ═════ ZT231, scena 9: komunikat jest, a głowica zimna ═════
    const w = T(9, 'wraca')
    const g9 = T(9, 'głowica')
    const k9 = kL(s9 - 0.1, g9 + 0.3)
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
      { t: g9 - 0.2, az: 20, el: -22, d: 30, cel: [2.6, 16.8, 15.8], fov: 28 },
      { t: zgl + 0.3, az: 2, el: -26, d: 22, cel: [2.6, 16.2, 16], fov: 28 },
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
  }
  scenaKoncowa(B, { ...q, p: z ? LED(0) : PAS })
  return q
}

export const Zt231HeadOverTemp = utworzFilm('ZT231', goraco)
export const Zt111ZoltaDioda = utworzFilm('ZT111', goraco)
