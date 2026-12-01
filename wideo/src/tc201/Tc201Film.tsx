import React, { useLayoutEffect, useMemo, useRef } from 'react'
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { ThreeCanvas } from '@remotion/three'
import { useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'

// Film produktowy Zebra TC201: zdjęcia producenta (tło już przezroczyste) w scenie three.js.
// Zdjęcia: docs/youtube/tc201-3d/zdjecia/*.webp (1500×2000). Czas w sekundach, 60 kl./s.

export const TC201_FPS = 60
export const TC201_CZAS = 20

export const ZDJECIA = {
  przodA: 'tc201-3d/zdjecia/przod-a.webp', // przód, widoczny lewy bok
  tylA: 'tc201-3d/zdjecia/tyl-a.webp', // tył, bok po lewej stronie kadru
  tylB: 'tc201-3d/zdjecia/tyl-b.webp', // tył, bok po prawej stronie kadru
  tylProsto: 'tc201-3d/zdjecia/tyl-prosto.webp',
  przodB: 'tc201-3d/zdjecia/przod-b.webp', // przód, widoczny prawy bok
} as const
export type Zdjecie = keyof typeof ZDJECIA

export const PLANSZA_W = 3 // 1500 px
export const PLANSZA_H = 4 // 2000 px
export const PODLOGA_Y = -1.58 // dół urządzenia na zdjęciach (v ≈ 0,105)
export const LIMONKA = new THREE.Color('#b8dc2a')

// ───────────────────────── czas ─────────────────────────

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export const odcinek = (t: number, a: number, b: number, e: (x: number) => number = Easing.inOut(Easing.cubic)) =>
  e(clamp01((t - a) / (b - a)))
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k

export type Wektor = [number, number, number]
type Klucz = { t: number; poz: Wektor; cel: Wektor; e?: (x: number) => number }

// Kamera: klucze (pozycja i punkt, na który patrzy); między kluczami wygładzone przejście.
const KAMERA: Klucz[] = [
  { t: 0, poz: [0.55, 0.4, 10.8], cel: [0, 0.05, 0] },
  { t: 5.3, poz: [-0.1, 0.1, 8.3], cel: [0, 0.05, 0], e: Easing.inOut(Easing.sin) },
  { t: 5.7, poz: [-0.05, 0.12, 8.1], cel: [0, 0.08, 0], e: Easing.linear },
  { t: 8.3, poz: [0.22, 0.98, 4.1], cel: [0, 0.86, 0] },
  { t: 9.5, poz: [-0.12, 0.92, 3.95], cel: [0, 0.84, 0], e: Easing.inOut(Easing.sin) },
  { t: 11.8, poz: [-1.1, 1.9, 15.2], cel: [0, -0.15, 0] },
  { t: 15.2, poz: [0.9, 1.55, 14.6], cel: [0.1, -0.15, 0], e: Easing.inOut(Easing.sin) },
  { t: 16.7, poz: [0.05, 0.28, 8.9], cel: [0.6, 0.05, 0] },
  { t: 20, poz: [0.2, 0.22, 8.3], cel: [0.62, 0.05, 0], e: Easing.out(Easing.sin) },
]

const kamera = (t: number) => {
  let i = 0
  while (i < KAMERA.length - 2 && t > KAMERA[i + 1].t) i++
  const a = KAMERA[i]
  const b = KAMERA[i + 1]
  const k = odcinek(t, a.t, b.t, b.e ?? Easing.inOut(Easing.cubic))
  const poz = a.poz.map((v, j) => lerp(v, b.poz[j], k)) as Wektor
  const cel = a.cel.map((v, j) => lerp(v, b.cel[j], k)) as Wektor
  return { poz, cel }
}

// ───────────────────────── shadery ─────────────────────────

export const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

// Zdjęcie: jasność, przelot światła po przekątnej (mocniej na ciemnej szybie), odbicie z wygaszeniem.
const FRAG_ZDJECIE = /* glsl */ `
uniform sampler2D map;
uniform float opacity;
uniform float jasnosc;
uniform float przelot;
uniform float przelotSila;
uniform float odbicie; // 0 = zwykłe zdjęcie, 1 = odbicie na podłodze
uniform float dolV;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(map, vUv);
  if (c.a < 0.004) discard;
  float lum = dot(c.rgb, vec3(0.299, 0.587, 0.114));
  float d = (vUv.x * 0.55 + vUv.y * 0.9) - przelot;
  float pas = exp(-d * d / 0.0022) + 0.45 * exp(-(d + 0.085) * (d + 0.085) / 0.00035);
  vec3 kolor = c.rgb * jasnosc + pas * przelotSila * (0.3 + 0.7 * (1.0 - lum)) * jasnosc;
  float a = c.a * opacity;
  if (odbicie > 0.5) {
    float zanik = 1.0 - smoothstep(dolV, dolV + 0.2, vUv.y);
    a *= 0.16 * zanik * zanik;
    kolor *= 0.8;
  }
  gl_FragColor = vec4(kolor, a);
}
`

// Poświata za urządzeniem: rozmyty kształt z kanału alfa, dodawana do tła.
const FRAG_POSWIATA = /* glsl */ `
uniform sampler2D map;
uniform float sila;
uniform vec3 kolor;
uniform float promien;
varying vec2 vUv;
void main() {
  float m = 0.0;
  for (int i = 0; i < 20; i++) {
    float kat = float(i) * 6.2831853 / 20.0;
    vec2 kier = vec2(cos(kat) * 1.333, sin(kat));
    for (int r = 1; r <= 4; r++) {
      m += texture2D(map, vUv + kier * promien * float(r) / 4.0).a;
    }
  }
  m /= 80.0;
  gl_FragColor = vec4(kolor * m * sila, 1.0);
}
`

// Tło: gradient promienisty z ditheringiem (bez pasów na ciemnym gradiencie po kompresji).
const FRAG_TLO = /* glsl */ `
uniform float jasnosc;
uniform vec3 limonka;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 p = (vUv - vec2(0.5, 0.52)) * vec2(1.6, 1.0);
  float r = length(p);
  vec3 srodek = vec3(0.165, 0.185, 0.205);
  vec3 brzeg = vec3(0.028, 0.032, 0.036);
  vec3 c = mix(srodek, brzeg, smoothstep(0.0, 0.42, r));
  float pas = exp(-pow((vUv.y - 0.43) / 0.035, 2.0)) * exp(-pow(p.x / 0.25, 2.0));
  c += limonka * pas * 0.05;
  c *= jasnosc;
  c += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}
`

// Plama światła na podłodze pod urządzeniem.
const FRAG_PLAMA = /* glsl */ `
uniform float sila;
uniform vec3 kolor;
varying vec2 vUv;
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float m = exp(-dot(p, p) * 3.2);
  float pierscien = exp(-pow((length(p) - 0.62) / 0.05, 2.0)) * 0.35;
  gl_FragColor = vec4(kolor * (m * 0.55 + pierscien) * sila, 1.0);
}
`

const VERT_PYL = /* glsl */ `
uniform float czas;
attribute float faza;
attribute float rozmiar;
varying float vJasnosc;
void main() {
  vec3 p = position;
  p.y = mod(p.y + czas * (0.08 + 0.06 * faza) + 6.0, 12.0) - 6.0;
  p.x += sin(czas * 0.35 + faza * 6.28) * 0.25;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = rozmiar * 260.0 / -mv.z;
  vJasnosc = 0.5 + 0.5 * sin(czas * 0.9 + faza * 12.0);
  gl_Position = projectionMatrix * mv;
}
`
const FRAG_PYL = /* glsl */ `
uniform float sila;
varying float vJasnosc;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  float m = exp(-dot(p, p) * 18.0);
  gl_FragColor = vec4(vec3(1.0, 0.97, 0.9) * m * sila * (0.35 + 0.65 * vJasnosc), 1.0);
}
`

// ───────────────────────── tekstury ─────────────────────────

export const useZdjecia = () => {
  const klucze = Object.keys(ZDJECIA) as Zdjecie[]
  const tekstury = useLoader(THREE.TextureLoader, klucze.map((k) => staticFile(ZDJECIA[k])))
  const gl = useThree((s) => s.gl)
  return useMemo(() => {
    const mapa = {} as Record<Zdjecie, THREE.Texture>
    klucze.forEach((k, i) => {
      const tx = tekstury[i]
      tx.anisotropy = gl.capabilities.getMaxAnisotropy()
      tx.minFilter = THREE.LinearMipmapLinearFilter
      tx.generateMipmaps = true
      tx.needsUpdate = true
      mapa[k] = tx
    })
    return mapa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tekstury, gl])
}

// ───────────────────────── elementy sceny ─────────────────────────

const Kamera: React.FC<{ t: number }> = ({ t }) => {
  const camera = useThree((s) => s.camera)
  useLayoutEffect(() => {
    const { poz, cel } = kamera(t)
    camera.position.set(...poz)
    camera.lookAt(...cel)
    camera.updateMatrixWorld()
  }, [t, camera])
  return null
}

export const Tlo: React.FC<{ jasnosc: number }> = ({ jasnosc }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG_TLO,
        uniforms: { jasnosc: { value: 0 }, limonka: { value: LIMONKA } },
        depthWrite: false,
      }),
    []
  )
  useLayoutEffect(() => {
    mat.uniforms.jasnosc.value = jasnosc
  }, [jasnosc, mat])
  return (
    <mesh position={[0, 4, -40]} renderOrder={-10} material={mat}>
      <planeGeometry args={[190, 110]} />
    </mesh>
  )
}

export const Pyl: React.FC<{ t: number; sila: number }> = ({ t, sila }) => {
  const { geometria, mat } = useMemo(() => {
    const N = 150
    const poz = new Float32Array(N * 3)
    const faza = new Float32Array(N)
    const rozmiar = new Float32Array(N)
    let ziarno = 7
    const los = () => {
      ziarno = (ziarno * 16807) % 2147483647
      return (ziarno - 1) / 2147483646
    }
    for (let i = 0; i < N; i++) {
      poz[i * 3] = (los() - 0.5) * 26
      poz[i * 3 + 1] = (los() - 0.5) * 12
      poz[i * 3 + 2] = -14 + los() * 17
      faza[i] = los()
      rozmiar[i] = 0.04 + los() * 0.09
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(poz, 3))
    g.setAttribute('faza', new THREE.BufferAttribute(faza, 1))
    g.setAttribute('rozmiar', new THREE.BufferAttribute(rozmiar, 1))
    const m = new THREE.ShaderMaterial({
      vertexShader: VERT_PYL,
      fragmentShader: FRAG_PYL,
      uniforms: { czas: { value: 0 }, sila: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    return { geometria: g, mat: m }
  }, [])
  useLayoutEffect(() => {
    mat.uniforms.czas.value = t
    mat.uniforms.sila.value = sila
  }, [t, sila, mat])
  return <points geometry={geometria} material={mat} renderOrder={5} frustumCulled={false} />
}

const nowyMatZdjecia = (odbicie: boolean) =>
  new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG_ZDJECIE,
    uniforms: {
      map: { value: null },
      opacity: { value: 1 },
      jasnosc: { value: 1 },
      przelot: { value: -2 },
      przelotSila: { value: 0 },
      odbicie: { value: odbicie ? 1 : 0 },
      dolV: { value: 0.105 },
    },
    transparent: true,
    depthWrite: false,
  })

export type StanKarty = {
  przod: THREE.Texture
  tyl?: THREE.Texture // jeśli jest — urządzenie ma bryłę i można je obrócić
  x: number
  y: number
  z: number
  obrot: number // obrót wokół osi pionowej (rad); π = widać tył
  krecenie: number // drobne odchylenie dla paralaksy (rad)
  krycie: number
  jasnosc: number
  przelot: number
  przelotSila: number
  poswiata: number
}

// Bryła urządzenia (zaokrąglony prostopadłościan) z limonkowymi przyciskami — widoczna tylko w trakcie obrotu.
const Bryla: React.FC = () => {
  const geom = useMemo(() => {
    const w = 1.1
    const h = 2.95
    const r = 0.26
    const s = new THREE.Shape()
    s.moveTo(-w / 2 + r, -h / 2)
    s.lineTo(w / 2 - r, -h / 2)
    s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r)
    s.lineTo(w / 2, h / 2 - r)
    s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2)
    s.lineTo(-w / 2 + r, h / 2)
    s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r)
    s.lineTo(-w / 2, -h / 2 + r)
    s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2)
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 5,
      curveSegments: 16,
    })
    g.center()
    return g
  }, [])
  return (
    <group position={[0, 0.06, 0]}>
      <mesh geometry={geom}>
        <meshStandardMaterial color="#1c1f22" roughness={0.55} metalness={0.15} />
      </mesh>
      {[-1, 1].map((strona) => (
        <mesh key={strona} position={[strona * 0.585, 0.32, 0]}>
          <boxGeometry args={[0.05, 0.34, 0.09]} />
          <meshStandardMaterial color="#b8dc2a" roughness={0.4} emissive="#3d4a0a" />
        </mesh>
      ))}
    </group>
  )
}

const GLEBOKOSC = 0.12 // połowa grubości bryły — tu leżą zdjęcia przodu i tyłu

export const Karta: React.FC<StanKarty> = (s) => {
  const matPrzod = useMemo(() => nowyMatZdjecia(false), [])
  const matTyl = useMemo(() => nowyMatZdjecia(false), [])
  const matOdbPrzod = useMemo(() => nowyMatZdjecia(true), [])
  const matOdbTyl = useMemo(() => nowyMatZdjecia(true), [])
  const matPoswiata = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG_POSWIATA,
        uniforms: {
          map: { value: null },
          sila: { value: 0 },
          kolor: { value: new THREE.Color('#c9d6e0') },
          promien: { value: 0.03 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  )
  const matPlama = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG_PLAMA,
        uniforms: { sila: { value: 0 }, kolor: { value: LIMONKA } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  )

  const kat = s.obrot + s.krecenie
  const cos = Math.cos(s.obrot)
  const widacPrzod = cos >= 0
  const wPelni = Math.pow(Math.abs(cos), 6) // poświata gaśnie, gdy urządzenie stoi bokiem

  useLayoutEffect(() => {
    for (const [m, tx] of [
      [matPrzod, s.przod],
      [matTyl, s.tyl ?? s.przod],
      [matOdbPrzod, s.przod],
      [matOdbTyl, s.tyl ?? s.przod],
    ] as const) {
      m.uniforms.map.value = tx
      m.uniforms.opacity.value = s.krycie
      m.uniforms.jasnosc.value = s.jasnosc
      m.uniforms.przelot.value = s.przelot
      m.uniforms.przelotSila.value = s.przelotSila
    }
    matPoswiata.uniforms.map.value = widacPrzod ? s.przod : s.tyl ?? s.przod
    matPoswiata.uniforms.sila.value = s.poswiata * s.krycie * wPelni
    matPlama.uniforms.sila.value = 0.32 * s.krycie * s.jasnosc
  })

  const zBryla = !!s.tyl
  const zPrzod = zBryla ? GLEBOKOSC : 0

  const urzadzenie = (odbicie: boolean) => (
    <group rotation={[0, kat, 0]}>
      <mesh position={[0, 0, zPrzod + 0.001]} material={odbicie ? matOdbPrzod : matPrzod} renderOrder={odbicie ? 1 : 3}>
        <planeGeometry args={[PLANSZA_W, PLANSZA_H]} />
      </mesh>
      {zBryla && (
        <mesh
          position={[0, 0, -GLEBOKOSC - 0.001]}
          rotation={[0, Math.PI, 0]}
          material={odbicie ? matOdbTyl : matTyl}
          renderOrder={odbicie ? 1 : 3}
        >
          <planeGeometry args={[PLANSZA_W, PLANSZA_H]} />
        </mesh>
      )}
      {zBryla && !odbicie && Math.abs(Math.sin(s.obrot)) > 0.03 && <Bryla />}
    </group>
  )

  return (
    <group position={[s.x, s.y, s.z]}>
      {/* poświata za urządzeniem — nie obraca się razem z nim */}
      <mesh position={[0, 0, -0.25]} material={matPoswiata} renderOrder={0}>
        <planeGeometry args={[PLANSZA_W, PLANSZA_H]} />
      </mesh>
      {urzadzenie(false)}
      {/* odbicie: lustro względem podłogi */}
      <group position={[0, 2 * (PODLOGA_Y - s.y), 0]} scale={[1, -1, 1]}>
        {urzadzenie(true)}
      </group>
      {/* plama światła na podłodze */}
      <mesh position={[0, PODLOGA_Y - s.y + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} material={matPlama} renderOrder={0}>
        <planeGeometry args={[3.4, 2.0]} />
      </mesh>
    </group>
  )
}

// ───────────────────────── scena ─────────────────────────

// Szereg pięciu ujęć (od lewej): przód z prawym bokiem, tył, [główne urządzenie], tył, przód z lewym bokiem.
export const SZEREG: { zdj: Zdjecie; x: number; z: number }[] = [
  { zdj: 'przodB', x: -5.8, z: -1.5 },
  { zdj: 'tylB', x: -2.9, z: -0.4 },
  { zdj: 'tylA', x: 2.9, z: -0.4 },
  { zdj: 'przodA', x: 5.8, z: -1.5 },
]

const Scena: React.FC<{ t: number }> = ({ t }) => {
  const zdj = useZdjecia()

  // Główne urządzenie
  const wejscie = odcinek(t, 0.2, 2.6, Easing.out(Easing.cubic))
  const obrot1 = odcinek(t, 4.5, 5.35, Easing.inOut(Easing.cubic)) // przód → tył
  const obrot2 = odcinek(t, 15.45, 16.5, Easing.inOut(Easing.cubic)) // tył → przód (inne ujęcie)
  const naLewo = odcinek(t, 15.3, 16.7)
  const glowny: StanKarty = {
    przod: t < 10 ? zdj.przodA : zdj.przodB,
    tyl: zdj.tylProsto,
    x: lerp(0, -1.45, naLewo),
    y: lerp(-0.55, 0, wejscie) + Math.sin(t * 1.1) * 0.025,
    z: 0,
    obrot: Math.PI * (obrot1 + obrot2),
    krecenie: t < 5 ? lerp(-0.12, 0.05, odcinek(t, 0, 5, Easing.inOut(Easing.sin))) : t > 16 ? lerp(0.0, -0.06, odcinek(t, 16, 20)) : 0,
    krycie: wejscie,
    jasnosc: lerp(0.15, 1, wejscie),
    // przeloty światła: wejście (przód), aparat i skaner (tył), finał (przód)
    przelot:
      t < 4.5 ? lerp(-0.3, 1.9, odcinek(t, 1.6, 3.6, Easing.inOut(Easing.quad)))
      : t < 10 ? lerp(0.9, 1.65, odcinek(t, 6.6, 8.6, Easing.inOut(Easing.quad)))
      : t < 16 ? lerp(-0.3, 1.9, odcinek(t, 12.0, 13.6, Easing.inOut(Easing.quad)))
      : lerp(-0.3, 1.9, odcinek(t, 16.9, 18.6, Easing.inOut(Easing.quad))),
    przelotSila: t < 10 && t > 4.5 ? 0.22 : 0.3,
    poswiata: 0.28,
  }

  // Pozostałe ujęcia w szeregu: wysuwają się zza głównego, potem odlatują na boki
  const szereg = SZEREG.map((p, i) => {
    const wysun = odcinek(t, 10.0 + i * 0.12, 11.5 + i * 0.12, Easing.out(Easing.cubic))
    const odlot = odcinek(t, 15.15, 15.95, Easing.in(Easing.cubic))
    return {
      klucz: p.zdj,
      stan: {
        przod: zdj[p.zdj],
        x: lerp(0, p.x, wysun) * (1 + odlot * 0.7),
        y: Math.sin(t * 1.15 + i * 1.7) * 0.035,
        z: lerp(-1.4, p.z, wysun) - odlot * 2.5,
        obrot: 0,
        krecenie: -p.x * 0.035,
        krycie: odcinek(t, 10.0 + i * 0.12, 10.45 + i * 0.12, Easing.out(Easing.quad)) * (1 - odlot),
        jasnosc: lerp(0.4, 1, wysun) * (1 - odlot * 0.6),
        przelot: lerp(-0.3, 1.9, odcinek(t, 12.0 + (i < 2 ? -(2 - i) : i - 1) * 0.28 + 0.1, 13.6 + (i < 2 ? -(2 - i) : i - 1) * 0.28 + 0.1, Easing.inOut(Easing.quad))),
        przelotSila: 0.26,
        poswiata: 0.25,
      } satisfies StanKarty,
    }
  })

  const swiatlo = odcinek(t, 0, 1.8, Easing.out(Easing.quad))

  return (
    <>
      <Kamera t={t} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 4, 6]} intensity={1.4} />
      <directionalLight position={[-4, 2, -3]} intensity={0.6} color="#d6f07a" />
      <Tlo jasnosc={swiatlo} />
      {szereg.map((k) => (k.stan.krycie > 0.001 ? <Karta key={k.klucz} {...k.stan} /> : null))}
      <Karta {...glowny} />
      <Pyl t={t} sila={0.35 * swiatlo} />
    </>
  )
}

// ───────────────────────── napisy ─────────────────────────

const Napisy: React.FC<{ t: number }> = ({ t }) => {
  const linia = (start: number) => {
    const k = odcinek(t, start, start + 0.8, Easing.out(Easing.cubic))
    return { opacity: k, transform: `translateX(${(1 - k) * 60}px)` }
  }
  const kreska = odcinek(t, 16.9, 17.8, Easing.out(Easing.cubic))
  return (
    <div
      style={{
        position: 'absolute',
        left: 1010,
        top: 400,
        fontFamily: 'Inter, Helvetica, Arial, sans-serif',
        color: '#fff',
      }}
    >
      <div style={{ ...linia(16.5), fontSize: 26, letterSpacing: '0.32em', fontWeight: 600, color: '#9aa4ad' }}>
        KOMPUTER MOBILNY
      </div>
      <div style={{ ...linia(16.65), fontSize: 118, fontWeight: 800, letterSpacing: '-0.02em', marginTop: 10, lineHeight: 1 }}>
        Zebra TC201
      </div>
      <div style={{ height: 6, width: 150 * kreska, background: '#b8dc2a', borderRadius: 3, marginTop: 30 }} />
      <div style={{ ...linia(17.1), fontSize: 30, fontWeight: 600, color: '#c9d0d6', marginTop: 30 }}>
        serwis-zebry.pl
      </div>
    </div>
  )
}

export const Tc201Film: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps, width, height } = useVideoConfig()
  const t = frame / fps
  const wyciemnienie = interpolate(t, [TC201_CZAS - 0.7, TC201_CZAS], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <ThreeCanvas
        linear
        flat
        width={width}
        height={height}
        camera={{ fov: 30, near: 0.1, far: 200, position: [0, 0, 10] }}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
      >
        <Scena t={t} />
      </ThreeCanvas>
      <Napisy t={t} />
      <AbsoluteFill style={{ backgroundColor: '#000', opacity: wyciemnienie }} />
    </AbsoluteFill>
  )
}
