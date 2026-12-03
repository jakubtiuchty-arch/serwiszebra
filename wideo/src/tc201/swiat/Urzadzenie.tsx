import React, { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useLoader } from '@react-three/fiber'
import { staticFile } from 'remotion'

// TC201 w skali 1:1 (165 mm wysokości): zdjęcia producenta na przodzie i tyle cienkiej bryły.
// Zdjęcie 1500×2000 px → płaszczyzna 3×4 j., urządzenie zajmuje ok. 78% wysokości → skala 0,0525 m/j.

export const SKALA = 0.0525
export const POL_GRUBOSCI = 0.0064 // TC201: 12,5 mm grubości
export const GORA_URZADZENIA = 1.64 * SKALA // górna krawędź względem środka zdjęcia

export const ZDJECIA = {
  przodA: 'tc201-3d/zdjecia/przod-a.webp',
  tylA: 'tc201-3d/zdjecia/tyl-a.webp',
  tylB: 'tc201-3d/zdjecia/tyl-b.webp',
  tylProsto: 'tc201-3d/zdjecia/tyl-prosto.webp',
  przodB: 'tc201-3d/zdjecia/przod-b.webp',
} as const
export type Zdjecie = keyof typeof ZDJECIA

export const useZdjeciaSRGB = () => {
  const klucze = Object.keys(ZDJECIA) as Zdjecie[]
  const oryginaly = useLoader(THREE.TextureLoader, klucze.map((k) => staticFile(ZDJECIA[k])))
  return useMemo(() => {
    const mapa = {} as Record<Zdjecie, THREE.Texture>
    klucze.forEach((k, i) => {
      const tx = oryginaly[i].clone()
      tx.colorSpace = THREE.SRGBColorSpace
      tx.anisotropy = 16
      tx.minFilter = THREE.LinearMipmapLinearFilter
      tx.generateMipmaps = true
      tx.needsUpdate = true
      mapa[k] = tx
    })
    return mapa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [oryginaly])
}

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

// Zdjęcie: kolor otoczenia (lekko), światło na krawędziach od strony otoczenia, przelot odbicia po szybie.
// Głębia zapisywana — efekt głębi ostrości widzi urządzenie i trzyma je ostre.
const FRAG = /* glsl */ `
uniform sampler2D map;
uniform float krycie;
uniform float jasnosc;
uniform vec3 tint;
uniform vec3 krawedzKolor;
uniform float krawedzSila;
uniform float przelot;
uniform float przelotSila;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(map, vUv);
  float a = c.a * krycie;
  if (a < 0.02) discard;
  // krawędź sylwetki: jak bardzo kanał alfa spada w pobliżu
  vec2 o = vec2(4.0 / 1500.0, 4.0 / 2000.0);
  float sasiad = min(min(texture2D(map, vUv + vec2(o.x, 0.0)).a, texture2D(map, vUv - vec2(o.x, 0.0)).a),
                     min(texture2D(map, vUv + vec2(0.0, o.y)).a, texture2D(map, vUv - vec2(0.0, o.y)).a));
  float krawedz = clamp(c.a - sasiad, 0.0, 1.0);
  float lum = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
  float d = (vUv.x * 0.55 + vUv.y * 0.9) - przelot;
  float pas = exp(-d * d / 0.0016) + 0.4 * exp(-(d + 0.07) * (d + 0.07) / 0.0003);
  vec3 kolor = c.rgb * tint * jasnosc;
  kolor += krawedzKolor * krawedz * krawedzSila;
  kolor += pas * przelotSila * (0.25 + 0.75 * (1.0 - lum)) * jasnosc * 0.35;
  gl_FragColor = vec4(kolor, a);
}
`

const nowyMaterial = () =>
  new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      map: { value: null },
      krycie: { value: 1 },
      jasnosc: { value: 1 },
      tint: { value: new THREE.Color(1, 1, 1) },
      krawedzKolor: { value: new THREE.Color(1, 1, 1) },
      krawedzSila: { value: 0 },
      przelot: { value: -2 },
      przelotSila: { value: 0 },
    },
    transparent: true,
    depthWrite: true,
  })

export type Oswietlenie = { tint: THREE.Color; krawedz: THREE.Color; krawedzSila: number }

export type StanUrzadzenia = {
  przod: THREE.Texture
  tyl?: THREE.Texture
  pozycja: THREE.Vector3
  kwaternion: THREE.Quaternion // orientacja „twarzą do kamery”
  obrot: number // obrót wokół własnej osi pionowej (π = tył)
  krycie: number
  jasnosc: number
  przelot: number
  przelotSila: number
  oswietlenie: Oswietlenie
  bryla?: boolean // bryła widoczna tylko w trakcie obrotu
}

const Bryla: React.FC = () => {
  const geom = useMemo(() => {
    const w = 1.1 * SKALA
    const h = 2.95 * SKALA
    const r = 0.26 * SKALA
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
      depth: POL_GRUBOSCI * 2 - 0.0035,
      bevelEnabled: true,
      bevelThickness: 0.0008,
      bevelSize: 0.0015,
      bevelSegments: 4,
      curveSegments: 16,
    })
    g.center()
    return g
  }, [])
  return (
    <group position={[0, 0.06 * SKALA, 0]}>
      <mesh geometry={geom}>
        <meshStandardMaterial color="#1b1e21" roughness={0.5} metalness={0.2} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.585 * SKALA, 0.32 * SKALA, 0]}>
          <boxGeometry args={[0.05 * SKALA, 0.34 * SKALA, 0.09 * SKALA]} />
          <meshStandardMaterial color="#b8dc2a" roughness={0.4} emissive="#2c3606" />
        </mesh>
      ))}
    </group>
  )
}

export const Urzadzenie: React.FC<StanUrzadzenia> = (s) => {
  const matPrzod = useMemo(nowyMaterial, [])
  const matTyl = useMemo(nowyMaterial, [])
  useLayoutEffect(() => {
    for (const [m, tx] of [
      [matPrzod, s.przod],
      [matTyl, s.tyl ?? s.przod],
    ] as const) {
      m.uniforms.map.value = tx
      m.uniforms.krycie.value = s.krycie
      m.uniforms.jasnosc.value = s.jasnosc
      ;(m.uniforms.tint.value as THREE.Color).copy(s.oswietlenie.tint)
      ;(m.uniforms.krawedzKolor.value as THREE.Color).copy(s.oswietlenie.krawedz)
      m.uniforms.krawedzSila.value = s.oswietlenie.krawedzSila
      m.uniforms.przelot.value = s.przelot
      m.uniforms.przelotSila.value = s.przelotSila
    }
  })
  if (s.krycie <= 0.001) return null
  const zBryla = !!s.tyl
  return (
    <group position={s.pozycja} quaternion={s.kwaternion}>
      <group rotation={[0, s.obrot, 0]}>
        <mesh position={[0, 0, zBryla ? POL_GRUBOSCI : 0]} material={matPrzod}>
          <planeGeometry args={[3 * SKALA, 4 * SKALA]} />
        </mesh>
        {zBryla && (
          <mesh position={[0, 0, -POL_GRUBOSCI]} rotation={[0, Math.PI, 0]} material={matTyl}>
            <planeGeometry args={[3 * SKALA, 4 * SKALA]} />
          </mesh>
        )}
        {zBryla && s.bryla && <Bryla />}
      </group>
    </group>
  )
}
