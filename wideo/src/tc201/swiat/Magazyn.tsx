import React, { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { MeshReflectorMaterial } from '@react-three/drei'
import { losowe, teksturaBetonu, teksturaEtykiety, teksturaEtykietyCelu, teksturaKartonu } from './tekstury'

// Magazyn wysokiego składowania: aleja główna wzdłuż osi -Z, regały po obu stronach (x = ±2,2…3,3 m),
// lampy co 6 m, przecznica z przenośnikiem (z ≈ −43 m). Wymiary w metrach.

export const ALEJA_X = 2.2
const GLEB = 1.1 // głębokość regału
const PRZESLO = 2.7
const POZIOMY = [0, 1.75, 3.5, 5.25, 7.0, 8.75]
const WYS_SLUPA = 9.9
export const Z_START = 18
export const Z_KONIEC = -100
export const PRZECZNICA: [number, number] = [-47, -39.5]
export const LAMPY_Z = Array.from({ length: 20 }, (_, i) => 15 - i * 6)
export const LAMPA_Y = 10.6
export const SKAN_CEL = new THREE.Vector3(-ALEJA_X + 0.02, 7.62, -34.2)
export const PUNKTY_WIFI = [new THREE.Vector3(-1.2, 9.7, -62), new THREE.Vector3(1.5, 9.7, -71), new THREE.Vector3(0.3, 9.7, -83)]

// Wspólny wzór instancji: macierze w tablicy
const ustawInstancje = (mesh: THREE.InstancedMesh | null, macierze: THREE.Matrix4[], kolory?: THREE.Color[]) => {
  if (!mesh) return
  macierze.forEach((m, i) => mesh.setMatrixAt(i, m))
  if (kolory) kolory.forEach((c, i) => mesh.setColorAt(i, c))
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  mesh.computeBoundingSphere()
}

const macierz = (x: number, y: number, z: number, sx: number, sy: number, sz: number, ry = 0) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)),
    new THREE.Vector3(sx, sy, sz)
  )

const wPrzecznicy = (z: number) => z > PRZECZNICA[0] - 0.2 && z < PRZECZNICA[1] + 0.2

// ───────────────────────── regały ─────────────────────────

const Regaly: React.FC<{ przesuniecie?: number; ziarno?: number; zakres?: [number, number] }> = ({ przesuniecie = 0, ziarno = 77, zakres }) => {
  const dane = useMemo(() => {
    const los = losowe(ziarno)
    const slupy: THREE.Matrix4[] = []
    const belki: THREE.Matrix4[] = []
    const palety: THREE.Matrix4[] = []
    const kartony: THREE.Matrix4[] = []
    const kartonyKolor: THREE.Color[] = []
    const etykiety: THREE.Matrix4[] = []
    const bazaKoloru = new THREE.Color()
    for (const strona of [-1, 1]) {
      const xLico = strona * (ALEJA_X + przesuniecie) // lico regału od strony alei
      const xTyl = strona * (ALEJA_X + przesuniecie + GLEB)
      for (let z = zakres ? zakres[0] : Z_START; z > (zakres ? zakres[1] : Z_KONIEC); z -= PRZESLO) {
        const zSrodek = z - PRZESLO / 2
        const przerwa = strona === 1 && przesuniecie === 0 && wPrzecznicy(zSrodek)
        const przerwaObie = przesuniecie === 0 && wPrzecznicy(zSrodek) && Math.abs(zSrodek - (PRZECZNICA[0] + PRZECZNICA[1]) / 2) < 2.2
        if (przerwa || przerwaObie) continue
        for (const zs of [z, z - PRZESLO]) {
          for (const xs of [xLico, xTyl]) slupy.push(macierz(xs, WYS_SLUPA / 2, zs, 0.09, WYS_SLUPA, 0.07))
        }
        POZIOMY.forEach((y, poziom) => {
          if (poziom > 0) {
            for (const xs of [xLico, xTyl]) belki.push(macierz(xs, y - 0.07, zSrodek, 0.06, 0.13, PRZESLO - 0.08))
            etykiety.push(macierz(xLico + strona * -0.032, y - 0.07, zSrodek + 0.6, 1, 1, 1, strona === 1 ? -Math.PI / 2 : Math.PI / 2))
          }
          // dwie palety w przęśle
          for (const k of [0, 1]) {
            if (los() < 0.1) continue
            const zp = zSrodek + (k === 0 ? 0.66 : -0.66)
            const xp = strona * (ALEJA_X + przesuniecie + GLEB / 2)
            const yp = y + (poziom > 0 ? 0 : 0.0)
            palety.push(macierz(xp, yp + 0.075, zp, 1.0, 0.15, 1.15))
            // ładunek: kartony 2×2 w podstawie, 1–3 warstwy
            const warstwy = poziom === POZIOMY.length - 1 ? 1 + Math.floor(los() * 2) : 1 + Math.floor(los() * 3)
            const wysKartonu = 0.32 + los() * 0.16
            const odcien = 0.82 + los() * 0.3
            for (let w = 0; w < warstwy; w++) {
              for (const dx of [-0.25, 0.25]) {
                for (const dz of [-0.28, 0.28]) {
                  if (w === warstwy - 1 && los() < 0.18) continue
                  const jx = (los() - 0.5) * 0.04
                  const jz = (los() - 0.5) * 0.04
                  kartony.push(
                    macierz(xp + dx + jx, yp + 0.15 + wysKartonu * (w + 0.5), zp + dz + jz, 0.48, wysKartonu - 0.01, 0.54, (los() - 0.5) * 0.06)
                  )
                  bazaKoloru.setRGB(odcien, odcien * (0.97 + los() * 0.04), odcien * (0.92 + los() * 0.06))
                  kartonyKolor.push(bazaKoloru.clone())
                }
              }
            }
          }
        })
      }
    }
    return { slupy, belki, palety, kartony, kartonyKolor, etykiety }
  }, [przesuniecie, ziarno, zakres])

  const tekKarton = useMemo(() => teksturaKartonu(5), [])
  const tekEtykieta = useMemo(() => teksturaEtykiety('14-06-C'), [])
  const rSlupy = useRef<THREE.InstancedMesh>(null)
  const rBelki = useRef<THREE.InstancedMesh>(null)
  const rPalety = useRef<THREE.InstancedMesh>(null)
  const rKartony = useRef<THREE.InstancedMesh>(null)
  const rEtykiety = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    ustawInstancje(rSlupy.current, dane.slupy)
    ustawInstancje(rBelki.current, dane.belki)
    ustawInstancje(rPalety.current, dane.palety)
    ustawInstancje(rKartony.current, dane.kartony, dane.kartonyKolor)
    ustawInstancje(rEtykiety.current, dane.etykiety)
  }, [dane])

  return (
    <group>
      <instancedMesh ref={rSlupy} args={[undefined, undefined, dane.slupy.length]} frustumCulled={false}>
        <boxGeometry />
        <meshStandardMaterial color="#1d4f8f" metalness={0.35} roughness={0.45} />
      </instancedMesh>
      <instancedMesh ref={rBelki} args={[undefined, undefined, dane.belki.length]} frustumCulled={false}>
        <boxGeometry />
        <meshStandardMaterial color="#e2651c" metalness={0.25} roughness={0.42} />
      </instancedMesh>
      <instancedMesh ref={rPalety} args={[undefined, undefined, dane.palety.length]} frustumCulled={false}>
        <boxGeometry />
        <meshStandardMaterial color="#8f6c43" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={rKartony} args={[undefined, undefined, dane.kartony.length]} frustumCulled={false}>
        <boxGeometry />
        <meshStandardMaterial map={tekKarton} roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={rEtykiety} args={[undefined, undefined, dane.etykiety.length]} frustumCulled={false}>
        <planeGeometry args={[0.32, 0.1]} />
        <meshStandardMaterial map={tekEtykieta} roughness={0.6} />
      </instancedMesh>
    </group>
  )
}

// ───────────────────────── lampy, snopy światła, kurz ─────────────────────────

const VERT_SNOP = /* glsl */ `
varying float vV;
varying float vKraw;
void main() {
  vV = uv.y;
  vec4 sw = modelMatrix * vec4(position, 1.0);
  vec3 n = normalize(mat3(modelMatrix) * normal);
  vec3 doKamery = normalize(cameraPosition - sw.xyz);
  vKraw = abs(dot(n, doKamery));
  gl_Position = projectionMatrix * viewMatrix * sw;
}
`
const FRAG_SNOP = /* glsl */ `
uniform float sila;
uniform vec3 kolor;
varying float vV;
varying float vKraw;
void main() {
  float wzdluz = pow(vV, 1.6);
  float m = wzdluz * pow(vKraw, 1.8) * sila;
  gl_FragColor = vec4(kolor * m, 1.0);
}
`

export const wlaczenieLampy = (t: number, i: number, start: number) => {
  // lampy zapalają się kolejno od kamery w głąb alei; krótkie mrugnięcie jak przy świetlówkach LED
  const t0 = start + i * 0.11
  if (t < t0) return 0
  const x = t - t0
  if (x < 0.06) return 0.9
  if (x < 0.12) return 0.15
  return Math.min(1, 0.5 + (x - 0.12) * 4)
}

const Lampy: React.FC<{ t: number; start: number; kameraZ: number }> = ({ t, start, kameraZ }) => {
  const matSnop = useMemo(
    () =>
      LAMPY_Z.map(
        () =>
          new THREE.ShaderMaterial({
            vertexShader: VERT_SNOP,
            fragmentShader: FRAG_SNOP,
            uniforms: { sila: { value: 0 }, kolor: { value: new THREE.Color('#fff2dc') } },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
          })
      ),
    []
  )
  const matLampy = useMemo(
    () => LAMPY_Z.map(() => new THREE.MeshStandardMaterial({ color: '#111', emissive: new THREE.Color('#fff4e2'), emissiveIntensity: 0 })),
    []
  )
  const jasnosci = LAMPY_Z.map((_, i) => wlaczenieLampy(t, i, start))
  useLayoutEffect(() => {
    jasnosci.forEach((j, i) => {
      matSnop[i].uniforms.sila.value = 0.055 * j
      matLampy[i].emissiveIntensity = 7 * j
    })
  })
  // 8 prawdziwych świateł punktowych przy lampach najbliższych kamerze (stała liczba — bez przebudowy shaderów)
  const najblizsze = LAMPY_Z.map((z, i) => ({ z, i }))
    .sort((a, b) => Math.abs(a.z - (kameraZ - 8)) - Math.abs(b.z - (kameraZ - 8)))
    .slice(0, 8)
  return (
    <group>
      {LAMPY_Z.map((z, i) => (
        <group key={z} position={[0, LAMPA_Y, z]}>
          <mesh position={[0, 0.08, 0]}>
            <boxGeometry args={[1.5, 0.12, 0.36]} />
            <meshStandardMaterial color="#2a2d31" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]} material={matLampy[i]}>
            <planeGeometry args={[1.36, 0.26]} />
          </mesh>
          <mesh position={[0, -5.0, 0]} material={matSnop[i]} renderOrder={4}>
            <cylinderGeometry args={[0.55, 3.0, 10, 40, 1, true]} />
          </mesh>
        </group>
      ))}
      {najblizsze.map(({ z, i }, n) => (
        <pointLight key={n} position={[0, LAMPA_Y - 0.4, z]} intensity={95 * jasnosci[i]} distance={0} decay={2} color="#fff0dc" />
      ))}
    </group>
  )
}

const VERT_KURZ = /* glsl */ `
uniform float czas;
attribute float faza;
varying float vJ;
void main() {
  vec3 p = position;
  p.y += sin(czas * 0.23 + faza * 31.0) * 0.35 + czas * 0.03;
  p.y = mod(p.y, 9.5) + 0.3;
  p.x += sin(czas * 0.17 + faza * 17.0) * 0.4;
  p.z += cos(czas * 0.13 + faza * 11.0) * 0.4;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = (1.0 + 1.6 * fract(faza * 7.0)) * 120.0 / -mv.z;
  // jaśniej w snopach lamp (co 6 m wzdłuż alei)
  float dz = abs(mod(p.z - 15.0 + 3.0, 6.0) - 3.0);
  float wSnopie = exp(-dz * dz / 2.2) * exp(-p.x * p.x / 3.5);
  vJ = (0.12 + 0.88 * wSnopie) * (0.6 + 0.4 * sin(czas * 1.3 + faza * 40.0)) * smoothstep(1.2, 4.0, -mv.z);
  gl_Position = projectionMatrix * mv;
}
`
const FRAG_KURZ = /* glsl */ `
uniform float sila;
varying float vJ;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  float m = exp(-dot(p, p) * 16.0);
  gl_FragColor = vec4(vec3(1.0, 0.95, 0.85) * m * vJ * sila, 1.0);
}
`

export const Kurz: React.FC<{ t: number; sila: number; z0: number; z1: number; szer?: number; n?: number }> = ({
  t,
  sila,
  z0,
  z1,
  szer = 2.0,
  n = 2600,
}) => {
  const { geom, mat } = useMemo(() => {
    const los = losowe(91)
    const poz = new Float32Array(n * 3)
    const faza = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      poz[i * 3] = (los() - 0.5) * 2 * szer
      poz[i * 3 + 1] = los() * 9.5
      poz[i * 3 + 2] = z1 + los() * (z0 - z1)
      faza[i] = los()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(poz, 3))
    g.setAttribute('faza', new THREE.BufferAttribute(faza, 1))
    const m = new THREE.ShaderMaterial({
      vertexShader: VERT_KURZ,
      fragmentShader: FRAG_KURZ,
      uniforms: { czas: { value: 0 }, sila: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    return { geom: g, mat: m }
  }, [n, szer, z0, z1])
  useLayoutEffect(() => {
    mat.uniforms.czas.value = t
    mat.uniforms.sila.value = sila
  })
  return <points geometry={geom} material={mat} frustumCulled={false} renderOrder={5} />
}

// Lampy nad alejką za przecznicą (widoczne przez przecznicę przy przenośniku) i światło w jej okolicy
const LampyBoczne: React.FC = () => (
  <group>
    {Array.from({ length: 12 }, (_, i) => -8 - i * 6).map((z) => (
      <mesh key={z} position={[4.65, LAMPA_Y, z]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.36, 0.26]} />
        <meshStandardMaterial color="#000" emissive="#fff4e2" emissiveIntensity={7} />
      </mesh>
    ))}
    <pointLight position={[4.65, 9.5, -40]} intensity={80} color="#fff0dc" decay={2} distance={0} />
    <pointLight position={[4.65, 9.5, -47]} intensity={80} color="#fff0dc" decay={2} distance={0} />
    <pointLight position={[9.0, 6.0, -43]} intensity={40} color="#ffe2b8" decay={2} distance={0} />
  </group>
)

// ───────────────────────── posadzka ─────────────────────────

const Posadzka: React.FC = () => {
  const beton = useMemo(() => teksturaBetonu(11, [5, 26]), [])
  const zSr = (Z_START + Z_KONIEC) / 2
  const dl = Z_START - Z_KONIEC
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2, 0, zSr]}>
        <planeGeometry args={[34, dl + 20]} />
        <MeshReflectorMaterial
          map={beton}
          blur={[400, 120]}
          resolution={1024}
          mixBlur={1}
          mixStrength={1.6}
          roughness={0.82}
          depthScale={0.6}
          minDepthThreshold={0.35}
          maxDepthThreshold={1.3}
          color="#8d8f92"
          metalness={0.35}
          mirror={0.35}
        />
      </mesh>
      {/* żółte linie bezpieczeństwa wzdłuż alei i pasy na przecznicy */}
      {[-1, 1].map((s) => (
        <mesh key={s} rotation={[-Math.PI / 2, 0, 0]} position={[s * (ALEJA_X - 0.18), 0.004, zSr]}>
          <planeGeometry args={[0.09, dl]} />
          <meshStandardMaterial color="#d8b416" roughness={0.6} emissive="#3a2c00" />
        </mesh>
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-1.5 + i * 0.5, 0.005, (PRZECZNICA[0] + PRZECZNICA[1]) / 2 + 3.4]}>
          <planeGeometry args={[0.28, 1.4]} />
          <meshStandardMaterial color="#e9e6d8" roughness={0.7} />
        </mesh>
      ))}
    </group>
  )
}

// ───────────────────────── przenośnik z paczkami ─────────────────────────

export const PRZENOSNIK_Z = -43.2
const PRZENOSNIK_Y = 0.86

const Przenosnik: React.FC<{ t: number }> = ({ t }) => {
  const tekKarton = useMemo(() => teksturaKartonu(9), [])
  const paczki = useMemo(() => {
    const los = losowe(13)
    return Array.from({ length: 16 }, (_, i) => ({
      x0: i * 1.05 + los() * 0.3,
      w: 0.35 + los() * 0.25,
      h: 0.2 + los() * 0.22,
      d: 0.3 + los() * 0.2,
      ry: (los() - 0.5) * 0.3,
    }))
  }, [])
  const dl = 16.5
  return (
    <group position={[-1.6, 0, PRZENOSNIK_Z]}>
      {/* rama, taśma, nogi */}
      <mesh position={[dl / 2, PRZENOSNIK_Y - 0.05, 0]}>
        <boxGeometry args={[dl, 0.08, 0.72]} />
        <meshStandardMaterial color="#1c1e21" roughness={0.6} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[dl / 2, PRZENOSNIK_Y + 0.02, s * 0.39]}>
          <boxGeometry args={[dl, 0.16, 0.05]} />
          <meshStandardMaterial color="#8a9097" metalness={0.7} roughness={0.35} />
        </mesh>
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <group key={i} position={[0.6 + i * 1.4, 0, 0]}>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[0, (PRZENOSNIK_Y - 0.1) / 2, s * 0.33]}>
              <boxGeometry args={[0.05, PRZENOSNIK_Y - 0.1, 0.05]} />
              <meshStandardMaterial color="#5c6269" metalness={0.6} roughness={0.4} />
            </mesh>
          ))}
        </group>
      ))}
      {paczki.map((p, i) => {
        const x = (((p.x0 + t * 0.55) % dl) + dl) % dl
        return (
          <mesh key={i} position={[x, PRZENOSNIK_Y + p.h / 2 + 0.0, 0]} rotation={[0, p.ry, 0]}>
            <boxGeometry args={[p.w, p.h, p.d]} />
            <meshStandardMaterial map={tekKarton} roughness={0.85} />
          </mesh>
        )
      })}
    </group>
  )
}

// ───────────────────────── cel skanera i punkty Wi-Fi ─────────────────────────

const CelSkanera: React.FC<{ trafienie: number }> = ({ trafienie }) => {
  const tek = useMemo(() => teksturaEtykietyCelu(), [])
  const matPodswietlenie = useMemo(
    () => new THREE.MeshBasicMaterial({ color: new THREE.Color('#5cff7a'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
    []
  )
  useLayoutEffect(() => {
    matPodswietlenie.opacity = 0.55 * trafienie
  })
  return (
    <group position={SKAN_CEL} rotation={[0, Math.PI / 2, 0]}>
      <mesh>
        <planeGeometry args={[0.42, 0.315]} />
        <meshStandardMaterial map={tek} roughness={0.5} emissive="#ffffff" emissiveIntensity={0.08} emissiveMap={tek} />
      </mesh>
      <mesh position={[0, 0, 0.004]} material={matPodswietlenie}>
        <planeGeometry args={[0.46, 0.35]} />
      </mesh>
    </group>
  )
}

const PunktyWifi: React.FC = () => (
  <group>
    {PUNKTY_WIFI.map((p, i) => (
      <group key={i} position={p}>
        <mesh>
          <cylinderGeometry args={[0.22, 0.22, 0.07, 32]} />
          <meshStandardMaterial color="#e9ecef" roughness={0.4} emissive="#ffffff" emissiveIntensity={0.25} />
        </mesh>
        <mesh position={[0, -0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.1, 0.16, 32]} />
          <meshStandardMaterial color="#000" emissive="#5ad1ff" emissiveIntensity={9} side={THREE.DoubleSide} />
        </mesh>
      </group>
    ))}
  </group>
)

// ───────────────────────── całość ─────────────────────────

export const Magazyn: React.FC<{ t: number; startLamp: number; kameraZ: number; trafienie: number; kurz: number }> = ({
  t,
  startLamp,
  kameraZ,
  trafienie,
  kurz,
}) => (
  <group>
    <color attach="background" args={['#06080b']} />
    <fogExp2 attach="fog" args={['#0a0e13', 0.03]} />
    <hemisphereLight args={['#9fb2c6', '#2a2520', 0.35]} />
    <ambientLight intensity={0.06} />
    <Posadzka />
    <Regaly />
    <Regaly przesuniecie={3.8} ziarno={78} zakres={[-6, -80]} />
    <LampyBoczne />
    <Lampy t={t} start={startLamp} kameraZ={kameraZ} />
    <Przenosnik t={t} />
    <CelSkanera trafienie={trafienie} />
    <PunktyWifi />
    <Kurz t={t} sila={kurz} z0={Z_START} z1={-60} />
  </group>
)
