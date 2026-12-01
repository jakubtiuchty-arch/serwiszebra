import React, { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import { MeshReflectorMaterial } from '@react-three/drei'
import { losowe, teksturaAsfaltu, teksturaKartonu } from './tekstury'

// Plac przed rampą nocą, deszcz. Urządzenie spada na mokry asfalt w punkcie (0, 0, 0);
// za nim ściana magazynu z otwartą bramą (ciepłe światło z wnętrza), z boku naczepa.

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

// Krople padające na kałuże: rozchodzące się kręgi w losowych komórkach siatki
const FRAG_KREGI = /* glsl */ `
uniform float czas;
uniform float sila;
uniform vec2 rozmiar;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 p = vUv * rozmiar / 0.22;
  float m = 0.0;
  for (int dx = -1; dx <= 1; dx++) {
    for (int dy = -1; dy <= 1; dy++) {
      vec2 kom = floor(p) + vec2(float(dx), float(dy));
      float h = hash(kom);
      vec2 srodek = kom + vec2(hash(kom + 1.3), hash(kom + 7.7));
      float okres = 0.9 + h * 0.8;
      float f = fract(czas / okres + h * 9.0);
      float r = length(p - srodek) * 0.22;
      float R = f * 0.09;
      float dr = (r - R) / 0.0035;
      m += exp(-dr * dr) * (1.0 - f) * (1.0 - f) * step(0.55, h);
    }
  }
  gl_FragColor = vec4(vec3(0.85, 0.8, 0.72) * m * sila, 1.0);
}
`

const VERT_DESZCZ = /* glsl */ `
uniform float czas;
attribute float faza;
attribute float koniec;
varying float vA;
void main() {
  vec3 p = position;
  float v = 6.5 + faza * 2.5;
  float y = mod(p.y - czas * v, 7.0);
  p.y = y - koniec * 0.16;
  p.x += -0.06 * koniec;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vA = 1.0 - koniec * 0.6;
  gl_Position = projectionMatrix * mv;
}
`
const FRAG_DESZCZ = /* glsl */ `
uniform float sila;
varying float vA;
void main() {
  gl_FragColor = vec4(vec3(0.78, 0.8, 0.85) * vA * sila, 1.0);
}
`

const Deszcz: React.FC<{ t: number }> = ({ t }) => {
  const { geom, mat } = useMemo(() => {
    const los = losowe(57)
    const N = 3800
    const poz = new Float32Array(N * 2 * 3)
    const faza = new Float32Array(N * 2)
    const koniec = new Float32Array(N * 2)
    for (let i = 0; i < N; i++) {
      const x = (los() - 0.5) * 7
      const y = los() * 7
      const z = -4.5 + los() * 5.4
      const f = los()
      for (let k = 0; k < 2; k++) {
        poz.set([x, y, z], (i * 2 + k) * 3)
        faza[i * 2 + k] = f
        koniec[i * 2 + k] = k
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(poz, 3))
    g.setAttribute('faza', new THREE.BufferAttribute(faza, 1))
    g.setAttribute('koniec', new THREE.BufferAttribute(koniec, 1))
    const m = new THREE.ShaderMaterial({
      vertexShader: VERT_DESZCZ,
      fragmentShader: FRAG_DESZCZ,
      uniforms: { czas: { value: 0 }, sila: { value: 0.35 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    return { geom: g, mat: m }
  }, [])
  useLayoutEffect(() => {
    mat.uniforms.czas.value = t
  })
  return <lineSegments geometry={geom} material={mat} frustumCulled={false} renderOrder={6} />
}

// Rozbryzg przy upadku: krople lecące po parabolach od punktu uderzenia
const VERT_ROZBRYZG = /* glsl */ `
uniform float t;
attribute vec3 v0;
varying float vA;
void main() {
  float tt = max(t, 0.0);
  vec3 p = v0 * tt + vec3(0.0, -4.9 * tt * tt, 0.0);
  p.y = max(p.y, 0.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = 3.6 * 0.6 / -mv.z;
  vA = step(0.0001, t) * clamp(1.0 - tt / 0.65, 0.0, 1.0);
  gl_Position = projectionMatrix * mv;
}
`
const FRAG_ROZBRYZG = /* glsl */ `
varying float vA;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  float m = exp(-dot(p, p) * 14.0);
  gl_FragColor = vec4(vec3(0.95, 0.9, 0.82) * m * vA * 0.6, 1.0);
}
`

const Rozbryzg: React.FC<{ tUderzenia: number }> = ({ tUderzenia }) => {
  const { geom, mat } = useMemo(() => {
    const los = losowe(61)
    const N = 260
    const poz = new Float32Array(N * 3)
    const v0 = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      const kat = los() * Math.PI * 2
      const pozioma = 0.25 + los() * 0.9
      v0.set([Math.cos(kat) * pozioma, 0.6 + los() * 1.6, Math.sin(kat) * pozioma * 0.6], i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(poz, 3))
    g.setAttribute('v0', new THREE.BufferAttribute(v0, 3))
    const m = new THREE.ShaderMaterial({
      vertexShader: VERT_ROZBRYZG,
      fragmentShader: FRAG_ROZBRYZG,
      uniforms: { t: { value: -1 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    return { geom: g, mat: m }
  }, [])
  useLayoutEffect(() => {
    mat.uniforms.t.value = tUderzenia
  })
  return <points geometry={geom} material={mat} frustumCulled={false} renderOrder={7} />
}

// Krąg na wodzie w miejscu uderzenia
const FRAG_FALA = /* glsl */ `
uniform float t;
varying vec2 vUv;
void main() {
  if (t <= 0.0) discard;
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  float m = 0.0;
  for (int i = 0; i < 3; i++) {
    float tt = t - float(i) * 0.12;
    if (tt <= 0.0) continue;
    float R = tt * 0.32;
    float dr = (r - R) / 0.007;
    m += exp(-dr * dr) * clamp(1.0 - tt / 1.2, 0.0, 1.0);
  }
  gl_FragColor = vec4(vec3(0.95, 0.88, 0.75) * m * 0.22, 1.0);
}
`

export const Rampa: React.FC<{ t: number; tUderzenia: number }> = ({ t, tUderzenia }) => {
  const asfalt = useMemo(() => teksturaAsfaltu(), [])
  const karton = useMemo(() => teksturaKartonu(17), [])
  const matKregi = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG_KREGI,
        uniforms: { czas: { value: 0 }, sila: { value: 0.12 }, rozmiar: { value: new THREE.Vector2(6, 6) } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  )
  const matFala = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG_FALA,
        uniforms: { t: { value: -1 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  )
  useLayoutEffect(() => {
    matKregi.uniforms.czas.value = t
    matFala.uniforms.t.value = tUderzenia
  })
  return (
    <group>
      <color attach="background" args={['#04060a']} />
      <fogExp2 attach="fog" args={['#0b0f16', 0.09]} />
      <hemisphereLight args={['#3b4a66', '#0d0b09', 0.25]} />
      {/* lampa sodowa nad bramą i światło z wnętrza */}
      <pointLight position={[-1.4, 3.6, -3.2]} intensity={38} color="#ffad5a" decay={2} distance={0} />
      <pointLight position={[-0.05, 0.5, -3.4]} intensity={3.5} color="#ffe3b8" decay={2} distance={0} />
      <pointLight position={[1.8, 0.6, -0.6]} intensity={1.2} color="#9fb6ff" decay={2} distance={0} />
      <mesh position={[-1.4, 3.75, -3.95]}>
        <sphereGeometry args={[0.09, 24, 16]} />
        <meshStandardMaterial color="#000" emissive="#ffa040" emissiveIntensity={14} />
      </mesh>
      {/* mokry asfalt */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]}>
        <planeGeometry args={[30, 30]} />
        <MeshReflectorMaterial
          map={asfalt}
          blur={[180, 40]}
          resolution={1024}
          mixBlur={0.6}
          mixStrength={2.6}
          roughness={0.35}
          depthScale={0.4}
          minDepthThreshold={0.2}
          maxDepthThreshold={1.2}
          color="#6f737a"
          metalness={0.7}
          mirror={0.75}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, -1]} material={matKregi} renderOrder={2}>
        <planeGeometry args={[6, 6]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]} material={matFala} renderOrder={3}>
        <planeGeometry args={[1.6, 1.6]} />
      </mesh>
      {/* ściana magazynu z bramami */}
      <mesh position={[0, 3, -4.6]}>
        <boxGeometry args={[16, 6, 0.3]} />
        <meshStandardMaterial color="#3a3f46" roughness={0.8} metalness={0.2} />
      </mesh>
      {/* otwarta brama: jasne wnętrze z regałami w oddali */}
      <mesh position={[-0.05, 1.45, -4.44]}>
        <planeGeometry args={[2.6, 2.9]} />
        <meshStandardMaterial color="#000" emissive="#ffd9a3" emissiveIntensity={0.85} />
      </mesh>
      {[-0.8, -0.05, 0.7].map((x, i) => (
        <mesh key={i} position={[x, 0.55 + i * 0.12, -4.4]}>
          <boxGeometry args={[0.6, 1.1 + i * 0.25, 0.05]} />
          <meshStandardMaterial map={karton} color="#5a4630" roughness={0.9} />
        </mesh>
      ))}
      {/* odbijacze i zamknięte bramy obok */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[-0.05 + s * 1.45, 0.5, -4.35]}>
          <boxGeometry args={[0.22, 0.45, 0.2]} />
          <meshStandardMaterial color="#111" roughness={0.9} />
        </mesh>
      ))}
      {[-3.9, 3.8].map((x, i) => (
        <mesh key={i} position={[x, 1.45, -4.43]}>
          <planeGeometry args={[2.6, 2.9]} />
          <meshStandardMaterial color="#6d737b" roughness={0.55} metalness={0.5} />
        </mesh>
      ))}
      {/* naczepa z boku z obrysówkami */}
      <mesh position={[3.4, 1.75, -1.8]}>
        <boxGeometry args={[0.1, 2.6, 6]} />
        <meshStandardMaterial color="#c9ccd1" roughness={0.6} metalness={0.3} />
      </mesh>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} position={[3.34, 0.55, -4.2 + i * 1.2]}>
          <boxGeometry args={[0.03, 0.05, 0.1]} />
          <meshStandardMaterial color="#000" emissive="#ff8a1a" emissiveIntensity={9} />
        </mesh>
      ))}
      <Deszcz t={t} />
      <Rozbryzg tUderzenia={tUderzenia} />
    </group>
  )
}
