import React, { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { MeshReflectorMaterial } from '@react-three/drei'
import { losowe, teksturaEtykiety, teksturaTowaru } from './tekstury'

// Aleja sklepu: dwa regały (gondole) z towarem wzdłuż osi -Z, jasne świetlówki, błyszcząca posadzka.

const ALEJA = 1.15
const GLEB = 0.55
const DL = 22
const Z0 = 8
const POLKI = [0.12, 0.52, 0.92, 1.32, 1.72]
const KOLORY = ['#d6402f', '#f2a81d', '#2d7fd1', '#2e9e57', '#f0e2c8', '#7a3fb0', '#e46ea0', '#1f2c4a', '#f5f5f0', '#ef6c21', '#4fb5c9', '#b7d63b']

const ustaw = (mesh: THREE.InstancedMesh | null, m: THREE.Matrix4[], k?: THREE.Color[]) => {
  if (!mesh) return
  m.forEach((x, i) => mesh.setMatrixAt(i, x))
  k?.forEach((c, i) => mesh.setColorAt(i, c))
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  mesh.computeBoundingSphere()
}

const Regaly: React.FC = () => {
  const dane = useMemo(() => {
    const los = losowe(303)
    const towary: THREE.Matrix4[] = []
    const kolory: THREE.Color[] = []
    const polki: THREE.Matrix4[] = []
    const listwy: THREE.Matrix4[] = []
    const v = new THREE.Vector3()
    const q = new THREE.Quaternion()
    const s = new THREE.Vector3()
    for (const strona of [-1, 1]) {
      const xLico = strona * ALEJA
      for (const y of POLKI) {
        polki.push(new THREE.Matrix4().compose(v.set(strona * (ALEJA + GLEB / 2), y - 0.015, Z0 - DL / 2), q.identity(), s.set(GLEB, 0.03, DL)))
        listwy.push(
          new THREE.Matrix4().compose(
            v.set(xLico - strona * 0.004, y + 0.02, Z0 - DL / 2),
            q.setFromEuler(new THREE.Euler(0, strona === 1 ? -Math.PI / 2 : Math.PI / 2, 0)),
            s.set(DL, 1, 1)
          )
        )
        // towar: bloki tego samego produktu obok siebie
        let z = Z0 - 0.05
        while (z > Z0 - DL + 0.2) {
          const kolor = new THREE.Color(KOLORY[Math.floor(los() * KOLORY.length)])
          const w = 0.07 + los() * 0.12
          const h = Math.min(0.34, 0.12 + los() * 0.24)
          const ile = 2 + Math.floor(los() * 5)
          for (let i = 0; i < ile && z > Z0 - DL + 0.2; i++) {
            for (let rz = 0; rz < 3; rz++) {
              towary.push(
                new THREE.Matrix4().compose(
                  v.set(xLico + strona * (0.07 + rz * 0.16), y + h / 2 + 0.002, z - w / 2),
                  q.setFromEuler(new THREE.Euler(0, strona === 1 ? -Math.PI / 2 : Math.PI / 2, 0)),
                  s.set(w * 0.97, h, 0.14)
                )
              )
              kolory.push(kolor.clone().multiplyScalar(0.92 + los() * 0.1))
            }
            z -= w
          }
          z -= 0.01 + los() * 0.03
        }
      }
    }
    return { towary, kolory, polki, listwy }
  }, [])
  const tekTowar = useMemo(() => teksturaTowaru(), [])
  const tekCena = useMemo(() => {
    const t = teksturaEtykiety('4,99')
    t.wrapS = THREE.RepeatWrapping
    t.repeat.set(DL / 0.55, 1)
    return t
  }, [])
  const rT = useRef<THREE.InstancedMesh>(null)
  const rP = useRef<THREE.InstancedMesh>(null)
  const rL = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    ustaw(rT.current, dane.towary, dane.kolory)
    ustaw(rP.current, dane.polki)
    ustaw(rL.current, dane.listwy)
  }, [dane])
  return (
    <group>
      <instancedMesh ref={rT} args={[undefined, undefined, dane.towary.length]} frustumCulled={false}>
        <boxGeometry />
        <meshStandardMaterial map={tekTowar} roughness={0.45} />
      </instancedMesh>
      <instancedMesh ref={rP} args={[undefined, undefined, dane.polki.length]} frustumCulled={false}>
        <boxGeometry />
        <meshStandardMaterial color="#e9ecef" roughness={0.4} metalness={0.2} />
      </instancedMesh>
      <instancedMesh ref={rL} args={[undefined, undefined, dane.listwy.length]} frustumCulled={false}>
        <planeGeometry args={[1, 0.045]} />
        <meshStandardMaterial map={tekCena} roughness={0.5} />
      </instancedMesh>
      {/* plecy gondoli i cokoły */}
      {[-1, 1].map((st) => (
        <group key={st}>
          <mesh position={[st * (ALEJA + GLEB), 1.0, Z0 - DL / 2]}>
            <boxGeometry args={[0.04, 2.0, DL]} />
            <meshStandardMaterial color="#f1f2f3" roughness={0.6} />
          </mesh>
          <mesh position={[st * (ALEJA + GLEB / 2), 0.05, Z0 - DL / 2]}>
            <boxGeometry args={[GLEB, 0.1, DL]} />
            <meshStandardMaterial color="#c8ccd0" roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export const Sklep: React.FC = () => (
  <group>
    <color attach="background" args={['#cfd5da']} />
    <fogExp2 attach="fog" args={['#dde2e6', 0.045]} />
    <hemisphereLight args={['#ffffff', '#b9b2a8', 1.1]} />
    <ambientLight intensity={0.25} />
    {[4, -1, -6, -11].map((z) => (
      <pointLight key={z} position={[0, 3.1, z]} intensity={16} color="#fff6ea" decay={2} distance={0} />
    ))}
    {/* świetlówki */}
    {Array.from({ length: 8 }, (_, i) => (
      <mesh key={i} position={[0, 3.4, 6 - i * 3]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.18, 2.2]} />
        <meshStandardMaterial color="#000" emissive="#ffffff" emissiveIntensity={6} />
      </mesh>
    ))}
    <mesh position={[0, 3.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <planeGeometry args={[8, 40]} />
      <meshStandardMaterial color="#f4f5f6" roughness={0.9} side={THREE.DoubleSide} />
    </mesh>
    {/* jasne okno wystawowe na końcu alei */}
    <mesh position={[0, 1.6, Z0 - DL - 1.5]}>
      <planeGeometry args={[6, 3.2]} />
      <meshStandardMaterial color="#000" emissive="#eef4ff" emissiveIntensity={1.4} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, Z0 - DL / 2]}>
      <planeGeometry args={[12, DL + 10]} />
      <MeshReflectorMaterial
        blur={[300, 80]}
        resolution={1024}
        mixBlur={1}
        mixStrength={1.1}
        roughness={0.3}
        depthScale={0.5}
        minDepthThreshold={0.3}
        maxDepthThreshold={1.2}
        color="#d9dbdc"
        metalness={0.15}
        mirror={0.4}
      />
    </mesh>
    <Regaly />
  </group>
)
