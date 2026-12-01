import React, { useLayoutEffect, useMemo } from 'react'
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { ThreeCanvas } from '@remotion/three'
import { useThree } from '@react-three/fiber'
import { Bloom, ChromaticAberration, DepthOfField, EffectComposer, Noise, SMAA, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { lerp, odcinek } from './Tc201Film'
import { Plansze, type ReklamaDane } from './Plansze'
import { Magazyn, PRZENOSNIK_Z, PUNKTY_WIFI, SKAN_CEL } from './swiat/Magazyn'
import { Rampa } from './swiat/Rampa'
import { Sklep } from './swiat/Sklep'
import { GORA_URZADZENIA, Urzadzenie, useZdjeciaSRGB, type Oswietlenie, type Zdjecie } from './swiat/Urzadzenie'

export type { ReklamaDane }

// Reklama TC201: urządzenie w miejscach, w których pracuje — magazyn wysokiego składowania, plac przed rampą
// w deszczu, sklep. Kamera przelatuje przez strefy (cięcia przez czerń przy zmianie strefy), urządzenie w skali 1:1
// trzyma się kadru, tło rozmyte głębią ostrości. Ujęcia zsynchronizowane ze scenami docs/youtube/tc201-reklama/sceny.json.

const FOV = 35
const PRZEJSCIE = 1.0
const WYPRZEDZENIE = 0.45
const CIECIE = 0.32 // połowa czasu przejścia przez czerń

type V3 = [number, number, number]
type Strefa = 'magazyn' | 'sklep' | 'rampa'
type Strona = 'przod' | 'tyl'
type Kadr = { poz: V3; cel: V3 }
type Ujecie = {
  strefa: Strefa
  widok: Zdjecie
  strona: Strona
  od: Kadr // kamera na początku ujęcia
  do: Kadr // i na końcu
  ruch?: (x: number) => number
  urz: { d: number; ox: number; oy: number } | 'swiat'
  kret?: number
  tekstPoLewej: boolean
  zaciemnienie: number
}

const OSWIETLENIE: Record<Strefa, Oswietlenie> = {
  magazyn: { tint: new THREE.Color(1.0, 0.95, 0.88), krawedz: new THREE.Color(1.0, 0.82, 0.55), krawedzSila: 0.32 },
  sklep: { tint: new THREE.Color(1.0, 1.0, 1.0), krawedz: new THREE.Color(1.0, 1.0, 1.0), krawedzSila: 0.22 },
  rampa: { tint: new THREE.Color(0.8, 0.78, 0.82), krawedz: new THREE.Color(1.0, 0.62, 0.28), krawedzSila: 0.65 },
}
const JASNOSC: Record<Strefa, number> = { magazyn: 0.9, sklep: 1.0, rampa: 0.72 }

// Urządzenie przy kamerze: d — odległość, ox/oy — przesunięcie w kadrze (m). ox ±0,098 ≈ 1/5 szerokości kadru.
const PRAWO = { d: 0.5, ox: 0.115, oy: -0.004 }
const LEWO = { d: 0.5, ox: -0.115, oy: -0.004 }

const UJECIA: Ujecie[] = [
  // 1 — pytanie: zapalają się lampy w alei, urządzenie wyłania się z ciemności
  {
    strefa: 'magazyn', widok: 'przodA', strona: 'przod',
    od: { poz: [0.25, 1.5, 13.5], cel: [0.0, 1.5, -30] }, do: { poz: [0.05, 1.48, 8.8], cel: [0, 1.45, -30] },
    urz: PRAWO, kret: 0.06, tekstPoLewej: true, zaciemnienie: 0.55,
  },
  // 2 — wydajność: szybki przelot alejką
  {
    strefa: 'magazyn', widok: 'przodB', strona: 'przod',
    od: { poz: [-0.15, 1.55, 6.5], cel: [-0.3, 1.5, -40] }, do: { poz: [-0.35, 1.9, -27], cel: [-0.2, 1.7, -70] },
    ruch: Easing.inOut(Easing.quad), urz: LEWO, kret: -0.05, tekstPoLewej: false, zaciemnienie: 0.5,
  },
  // 3 — ekran: sklep
  {
    strefa: 'sklep', widok: 'przodB', strona: 'przod',
    od: { poz: [0.25, 1.42, 5.2], cel: [-0.15, 1.2, -10] }, do: { poz: [0.1, 1.42, 3.2], cel: [-0.2, 1.2, -10] },
    urz: { d: 0.38, ox: -0.085, oy: -0.004 }, kret: -0.05, tekstPoLewej: false, zaciemnienie: 0.72,
  },
  // 4 — wytrzymałość: upadek na mokry asfalt w deszczu
  {
    strefa: 'rampa', widok: 'przodB', strona: 'przod',
    od: { poz: [0.15, 0.14, 0.52], cel: [0.075, 0.1, 0] }, do: { poz: [0.12, 0.13, 0.46], cel: [0.065, 0.1, 0] },
    urz: 'swiat', tekstPoLewej: false, zaciemnienie: 0.5,
  },
  // 5 — skaner: odczyt etykiety wysoko na regale
  {
    strefa: 'magazyn', widok: 'tylProsto', strona: 'tyl',
    od: { poz: [0.95, 1.3, -23.2], cel: [-0.94, 3.89, -32.67] }, do: { poz: [0.85, 1.36, -24.4], cel: [-1.05, 4.05, -33.1] },
    urz: { d: 0.46, ox: -0.135, oy: -0.062 }, tekstPoLewej: false, zaciemnienie: 0.5,
  },
  // 6 — łączność: punkty dostępowe Wi-Fi pod sufitem
  {
    strefa: 'magazyn', widok: 'przodA', strona: 'przod',
    od: { poz: [-0.6, 2.1, -34.5], cel: [0.3, 5.0, -60] }, do: { poz: [0.1, 2.3, -36.8], cel: [0.5, 5.2, -60] },
    urz: PRAWO, kret: 0.05, tekstPoLewej: true, zaciemnienie: 0.55,
  },
  // 7 — bateria: przenośnik z paczkami, praca na całą zmianę (taśma biegnie od lewego dołu w głąb)
  {
    strefa: 'magazyn', widok: 'tylA', strona: 'tyl',
    od: { poz: [-1.3, 1.2, PRZENOSNIK_Z + 2.8], cel: [5.5, 0.72, PRZENOSNIK_Z - 0.6] },
    do: { poz: [-0.9, 1.22, PRZENOSNIK_Z + 2.3], cel: [6.0, 0.72, PRZENOSNIK_Z - 0.6] },
    urz: PRAWO, kret: 0.04, tekstPoLewej: true, zaciemnienie: 0.58,
  },
  // 8 — bezpieczeństwo i dźwięk: sklep
  {
    strefa: 'sklep', widok: 'przodA', strona: 'przod',
    od: { poz: [-0.35, 1.5, 1.5], cel: [0.45, 1.25, -12] }, do: { poz: [-0.2, 1.5, -0.6], cel: [0.5, 1.25, -12] },
    urz: PRAWO, kret: 0.05, tekstPoLewej: true, zaciemnienie: 0.75,
  },
  // 9 — konfiguracje: szereg pięciu ujęć w alei
  {
    strefa: 'magazyn', widok: 'tylProsto', strona: 'tyl',
    od: { poz: [0, 1.5, 0.4], cel: [0, 1.42, -30] }, do: { poz: [0, 1.52, 1.3], cel: [0, 1.42, -30] },
    urz: { d: 0.95, ox: 0, oy: -0.07 }, tekstPoLewej: false, zaciemnienie: 0.62,
  },
  // 10 — zamówienie
  {
    strefa: 'magazyn', widok: 'przodB', strona: 'przod',
    od: { poz: [0.1, 1.5, 3.4], cel: [0, 1.42, -30] }, do: { poz: [0.05, 1.5, 4.9], cel: [0, 1.42, -30] },
    urz: LEWO, kret: -0.05, tekstPoLewej: false, zaciemnienie: 0.55,
  },
]

// Szereg (ujęcie 9): przesunięcia w kadrze względem urządzenia głównego
const SZEREG: { zdj: Zdjecie; ox: number; dd: number }[] = [
  { zdj: 'przodB', ox: -0.36, dd: 0.12 },
  { zdj: 'tylB', ox: -0.18, dd: 0.03 },
  { zdj: 'tylA', ox: 0.18, dd: 0.03 },
  { zdj: 'przodA', ox: 0.36, dd: 0.12 },
]

// ───────────────────────── oś czasu ─────────────────────────

const poczatki = (dane: ReklamaDane) => dane.sceny.map((s, i) => (i === 0 ? 0 : s.od - WYPRZEDZENIE))
const ciecieMiedzy = (i: number) => i > 0 && UJECIA[i].strefa !== UJECIA[i - 1].strefa

const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]

const kadrUjecia = (i: number, t: number, start: number[], koniec: number): Kadr => {
  const u = UJECIA[i]
  const a = start[i]
  const b = i + 1 < start.length ? start[i + 1] + PRZEJSCIE : koniec
  const k = odcinek(t, a, b, u.ruch ?? Easing.inOut(Easing.sin))
  return { poz: lerp3(u.od.poz, u.do.poz, k), cel: lerp3(u.od.cel, u.do.cel, k) }
}

const KATY = UJECIA.reduce<number[]>((acc, u, i) => {
  if (i === 0) return [0]
  const p = UJECIA[i - 1]
  const krok = p.strona !== u.strona ? Math.PI : p.widok !== u.widok ? 2 * Math.PI : 0
  return [...acc, acc[i - 1] + krok]
}, [])

const ostatniWidok = (i: number, strona: Strona, domyslny: Zdjecie): Zdjecie => {
  for (let j = i; j >= 0; j--) if (UJECIA[j].strona === strona) return UJECIA[j].widok
  return domyslny
}

// Cały stan klatki liczony w JS (kamera, urządzenie, efekty) — ten sam dla sceny 3D i warstwy HTML
const stanKlatki = (t: number, dane: ReklamaDane) => {
  const start = poczatki(dane)
  let i = 0
  while (i < start.length - 1 && t >= start[i + 1]) i++
  const u = UJECIA[i]
  const ciecie = ciecieMiedzy(i)
  const k = i === 0 || ciecie ? 1 : odcinek(t, start[i], start[i] + PRZEJSCIE, Easing.inOut(Easing.cubic))
  const p = UJECIA[Math.max(0, i - 1)]

  // kamera
  const teraz = kadrUjecia(i, t, start, dane.koniec)
  const wczesniej = kadrUjecia(Math.max(0, i - 1), t, start, dane.koniec)
  const poz = new THREE.Vector3(...lerp3(wczesniej.poz, teraz.poz, k))
  const cel = new THREE.Vector3(...lerp3(wczesniej.cel, teraz.cel, k))
  const naprzod = cel.clone().sub(poz).normalize()
  const prawo = naprzod.clone().cross(new THREE.Vector3(0, 1, 0)).normalize()
  const gora = prawo.clone().cross(naprzod).normalize()

  // obrót urządzenia i zdjęcia na obu stronach
  const opoznienie = ciecie ? CIECIE : 0
  const kObrot = i === 0 ? 1 : odcinek(t, start[i] + opoznienie, start[i] + opoznienie + 0.9, Easing.inOut(Easing.cubic))
  const obrot = lerp(KATY[Math.max(0, i - 1)], KATY[i], kObrot)
  const pelnyObrot = i > 0 && p.strona === u.strona && p.widok !== u.widok
  const zamiana = pelnyObrot ? kObrot >= 0.5 : true
  const przod = ostatniWidok(zamiana ? i : Math.max(0, i - 1), 'przod', 'przodA')
  const tyl = ostatniWidok(zamiana ? i : Math.max(0, i - 1), 'tyl', 'tylProsto')

  // pozycja urządzenia
  let pozUrz: THREE.Vector3
  let tUderzenia = -1
  if (u.urz === 'swiat') {
    // upadek na asfalt (ujęcie 4): spada z góry kadru, odbija się, krople i kręgi na wodzie
    const t0 = start[i] + CIECIE + 0.35
    const spadek = odcinek(t, t0, t0 + 0.8, Easing.bounce)
    pozUrz = new THREE.Vector3(-0.01, 0.083 + 0.42 * (1 - spadek), 0)
    tUderzenia = t - (t0 + 0.8 * 0.3636)
  } else {
    const ou = p.urz !== 'swiat' && !ciecie ? p.urz : u.urz
    const d = lerp(ou.d, u.urz.d, k)
    const ox = lerp(ou.ox, u.urz.ox, k)
    const oy = lerp(ou.oy, u.urz.oy, k)
    const kolysanie = Math.sin(t * 0.9) * 0.003
    pozUrz = poz.clone().addScaledVector(naprzod, d).addScaledVector(prawo, ox).addScaledVector(gora, oy + kolysanie)
  }
  const kwaternion = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().lookAt(poz, pozUrz, u.urz === 'swiat' ? new THREE.Vector3(0, 1, 0) : gora)
  )
  const kret = lerp(p.kret ?? 0, u.kret ?? 0, k) + Math.sin(t * 0.45) * 0.02
  const gorneOkno = pozUrz.clone().addScaledVector(gora, GORA_URZADZENIA)

  const bryla = Math.abs(Math.sin(obrot)) > 0.02
  return { start, i, k, u, poz, cel, naprzod, prawo, gora, obrot: obrot + kret, bryla, przod, tyl, pozUrz, kwaternion, tUderzenia, gorneOkno }
}

type Stan = ReturnType<typeof stanKlatki>

// ───────────────────────── efekty przy urządzeniu ─────────────────────────

// Wstęga zwrócona do kamery: uv.x w poprzek (rdzeń pośrodku), uv.y wzdłuż od A do B
const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
const FRAG_WIAZKA = /* glsl */ `
uniform float sila;
uniform float zasieg;
uniform vec3 kolor;
varying vec2 vUv;
void main() {
  if (vUv.y > zasieg) discard;
  float x = (vUv.x - 0.5) * 2.0;
  float rdzen = exp(-x * x * 18.0) + 0.25 * exp(-x * x * 2.5);
  float dy = (vUv.y - zasieg) / 0.02;
  float czolo = exp(-dy * dy) * 1.2;
  gl_FragColor = vec4(kolor * (rdzen + czolo * exp(-x * x * 4.0)) * sila, 1.0);
}
`
const FRAG_IMPULSY = /* glsl */ `
uniform float czas;
uniform float sila;
varying vec2 vUv;
void main() {
  float x = (vUv.x - 0.5) * 2.0;
  float pas = exp(-x * x * 10.0) + 0.2 * exp(-x * x * 1.5);
  float f = fract(vUv.y * 5.0 + czas * 0.9);
  float f2 = f * f;
  float impuls = f2 * f2 * f2 * f2 * f2 * 2.4;
  gl_FragColor = vec4(vec3(0.35, 0.82, 1.0) * pas * (0.7 + impuls * 2.0) * sila * 1.6, 1.0);
}
`

// Wstęga od A do B zwrócona do kamery (szerokość wA przy A, wB przy B) — wiązka skanera, łącza Wi-Fi
const Promien: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; rA: number; rB: number; mat: THREE.ShaderMaterial; kamera: THREE.Vector3 }> = ({
  a,
  b,
  rA,
  rB,
  mat,
  kamera,
}) => {
  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3))
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2))
    g.setIndex([0, 1, 2, 2, 1, 3])
    return g
  }, [])
  const kier = b.clone().sub(a).normalize()
  const bokA = kier.clone().cross(a.clone().sub(kamera)).normalize().multiplyScalar(rA)
  const bokB = kier.clone().cross(b.clone().sub(kamera)).normalize().multiplyScalar(rB)
  const poz = geom.getAttribute('position') as THREE.BufferAttribute
  poz.setXYZ(0, a.x - bokA.x, a.y - bokA.y, a.z - bokA.z)
  poz.setXYZ(1, a.x + bokA.x, a.y + bokA.y, a.z + bokA.z)
  poz.setXYZ(2, b.x - bokB.x, b.y - bokB.y, b.z - bokB.z)
  poz.setXYZ(3, b.x + bokB.x, b.y + bokB.y, b.z + bokB.z)
  poz.needsUpdate = true
  return <mesh geometry={geom} material={mat} renderOrder={8} frustumCulled={false} />
}

const Wiazka: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; zasieg: number; sila: number; kamera: THREE.Vector3 }> = ({ a, b, zasieg, sila, kamera }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG_WIAZKA,
        uniforms: { sila: { value: 0 }, zasieg: { value: 0 }, kolor: { value: new THREE.Color(6.0, 4.6, 1.4) } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    []
  )
  useLayoutEffect(() => {
    mat.uniforms.sila.value = sila
    mat.uniforms.zasieg.value = zasieg
  })
  if (sila <= 0.001) return null
  return <Promien a={a} b={b} rA={0.0035} rB={0.07} mat={mat} kamera={kamera} />
}

const Impulsy: React.FC<{ do_: THREE.Vector3; czas: number; sila: number; kamera: THREE.Vector3 }> = ({ do_, czas, sila, kamera }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG_IMPULSY,
        uniforms: { czas: { value: 0 }, sila: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    []
  )
  useLayoutEffect(() => {
    mat.uniforms.czas.value = czas
    mat.uniforms.sila.value = sila
  })
  if (sila <= 0.001) return null
  return (
    <>
      {PUNKTY_WIFI.map((p, n) => (
        <Promien key={n} a={do_} b={p} rA={0.003} rB={0.16} mat={mat} kamera={kamera} />
      ))}
    </>
  )
}

const KameraRig: React.FC<{ poz: THREE.Vector3; cel: THREE.Vector3; gora: THREE.Vector3 }> = ({ poz, cel, gora }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  useLayoutEffect(() => {
    camera.position.copy(poz)
    camera.up.copy(gora)
    camera.lookAt(cel)
    if (camera.fov !== FOV || camera.near !== 0.01) {
      camera.fov = FOV
      camera.near = 0.01
      camera.far = 260
      camera.updateProjectionMatrix()
    }
    camera.updateMatrixWorld()
  })
  return null
}

// ───────────────────────── scena ─────────────────────────

const Scena: React.FC<{ t: number; s: Stan; efekty: string }> = ({ t, s, efekty }) => {
  const zdj = useZdjeciaSRGB()
  const { start, i, u } = s
  const strefa = u.strefa
  const wejscie = odcinek(t, 1.3, 3.2, Easing.out(Easing.cubic))
  const pojawienie = odcinek(t, 1.3, 1.55)
  const sekunda = t - start[i] - (ciecieMiedzy(i) ? CIECIE : 0)
  const przelot = lerp(-0.3, 1.9, odcinek(sekunda, 1.1, 2.6, Easing.inOut(Easing.quad)))

  // skaner (ujęcie 5)
  const tSkan = t - start[4] - 1.2
  const zasieg = odcinek(tSkan, 0, 0.45, Easing.in(Easing.quad))
  const trafienie = i === 4 ? odcinek(tSkan, 0.45, 0.6) * (0.75 + 0.25 * Math.sin(t * 14)) : 0
  const silaWiazki = i === 4 ? odcinek(tSkan, 0, 0.05) * (1 - odcinek(t, start[5] - 0.2, start[5] + 0.2)) : 0

  // szereg (ujęcie 9) i odlot (ujęcie 10)
  const tS = start[8]
  const szereg = SZEREG.map((sz, n) => {
    const wysun = odcinek(t, tS + 0.3 + n * 0.1, tS + 1.8 + n * 0.1, Easing.out(Easing.cubic))
    const odlot = odcinek(t, start[9] - 0.1, start[9] + 0.7, Easing.in(Easing.cubic))
    const d = 0.95 + sz.dd * wysun + odlot * 0.8
    const ox = sz.ox * wysun * (1 + odlot * 0.6)
    const pozycja = s.poz.clone().addScaledVector(s.naprzod, d).addScaledVector(s.prawo, ox).addScaledVector(s.gora, -0.07)
    return {
      klucz: sz.zdj,
      pozycja,
      kwaternion: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(s.poz, pozycja, s.gora)),
      krycie: (i === 8 || i === 9 ? odcinek(t, tS + 0.3 + n * 0.1, tS + 0.7 + n * 0.1) : 0) * (1 - odlot),
      przelot: lerp(-0.3, 1.9, odcinek(t, tS + 2.4 + n * 0.22, tS + 3.9 + n * 0.22, Easing.inOut(Easing.quad))),
    }
  })

  // ostrość: na urządzeniu; przy odczycie skanera przeskakuje na etykietę i wraca
  const kFokus = i === 4 ? odcinek(tSkan, 0.4, 1.2) * (1 - odcinek(tSkan, 5.2, 6.2)) : 0
  const fokus = s.pozUrz.clone().lerp(SKAN_CEL, kFokus)
  const zakresOstrosci = lerp(strefa === 'rampa' ? 0.18 : i === 8 || i === 9 ? 0.5 : 0.28, 2.2, kFokus)

  return (
    <>
      <KameraRig poz={s.poz} cel={s.cel} gora={s.gora} />
      {strefa === 'magazyn' && <Magazyn t={t} startLamp={0.15} kameraZ={s.poz.z} trafienie={trafienie} kurz={0.55} />}
      {strefa === 'sklep' && <Sklep />}
      {strefa === 'rampa' && <Rampa t={t} tUderzenia={s.tUderzenia} />}
      <Urzadzenie
        przod={zdj[s.przod]}
        tyl={zdj[s.tyl]}
        pozycja={s.pozUrz}
        kwaternion={s.kwaternion}
        obrot={s.obrot}
        bryla={s.bryla}
        krycie={i === 0 ? pojawienie : 1}
        jasnosc={JASNOSC[strefa] * (i === 0 ? lerp(0.02, 1, wejscie) : 1)}
        przelot={przelot}
        przelotSila={u.strona === 'tyl' ? 0.25 : 0.45}
        oswietlenie={OSWIETLENIE[strefa]}
      />
      {szereg.map((sz) =>
        sz.krycie > 0.001 ? (
          <Urzadzenie
            key={sz.klucz}
            przod={zdj[sz.klucz]}
            pozycja={sz.pozycja}
            kwaternion={sz.kwaternion}
            obrot={0}
            krycie={sz.krycie}
            jasnosc={JASNOSC.magazyn}
            przelot={sz.przelot}
            przelotSila={0.4}
            oswietlenie={OSWIETLENIE.magazyn}
          />
        ) : null
      )}
      {strefa === 'magazyn' && <Wiazka a={s.gorneOkno} b={SKAN_CEL} zasieg={zasieg} sila={silaWiazki} kamera={s.poz} />}
      {strefa === 'magazyn' && (
        <Impulsy do_={s.gorneOkno} kamera={s.poz} czas={t} sila={i === 5 ? odcinek(t, start[5] + 0.9, start[5] + 1.6) * (1 - odcinek(t, start[6], start[6] + 0.5)) : 0} />
      )}
      {efekty !== 'brak' && (
        // bez MSAA: przy multisamplingu bloom daje czarny kadr, a głębia ostrości artefakty (ANGLE w renderze)
        <EffectComposer multisampling={0}>
          <DepthOfField target={fokus} focusRange={zakresOstrosci} bokehScale={strefa === 'sklep' ? 4.5 : 5.5} />
          <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.82} luminanceSmoothing={0.2} />
          <ChromaticAberration offset={new THREE.Vector2(0.0004, 0.0004)} radialModulation modulationOffset={0.4} />
          <Noise opacity={0.05} premultiply />
          <Vignette offset={0.3} darkness={0.62} />
          <SMAA />
        </EffectComposer>
      )}
    </>
  )
}

// ───────────────────────── warstwa HTML: etykieta odczytu skanera ─────────────────────────

const rzut = (s: Stan, punkt: THREE.Vector3, w: number, h: number) => {
  const kam = new THREE.PerspectiveCamera(FOV, w / h, 0.01, 260)
  kam.position.copy(s.poz)
  kam.up.copy(s.gora)
  kam.lookAt(s.cel)
  kam.updateMatrixWorld()
  const v = punkt.clone().project(kam)
  return { x: (v.x * 0.5 + 0.5) * w, y: (1 - (v.y * 0.5 + 0.5)) * h }
}

const Odczyt: React.FC<{ t: number; s: Stan; w: number; h: number }> = ({ t, s, w, h }) => {
  if (s.i !== 4) return null
  const tSkan = t - s.start[4] - 1.2
  const k = odcinek(tSkan, 0.55, 0.9, Easing.out(Easing.back(1.6)))
  const wyj = 1 - odcinek(t, s.start[5] - 0.3, s.start[5])
  if (k <= 0) return null
  const { x, y } = rzut(s, SKAN_CEL, w, h)
  const odleglosc = s.gorneOkno.distanceTo(SKAN_CEL)
  return (
    <div
      style={{
        position: 'absolute',
        right: w - x + 30,
        top: y - 50,
        transform: `scale(${0.6 + 0.4 * k})`,
        transformOrigin: 'right center',
        opacity: Math.min(1, k) * wyj,
        fontFamily: 'Inter, Helvetica, Arial, sans-serif',
        background: 'rgba(8,12,10,0.78)',
        border: '2px solid #5cff7a',
        borderRadius: 12,
        padding: '12px 18px',
        color: '#fff',
        boxShadow: '0 0 30px rgba(92,255,122,0.35)',
      }}
    >
      <div style={{ fontSize: 20, fontWeight: 800, color: '#5cff7a', letterSpacing: '0.08em' }}>✓ ODCZYTANO · {odleglosc.toFixed(0)} m</div>
      <div style={{ fontSize: 26, fontWeight: 700, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>5 901234 123457</div>
    </div>
  )
}

// ───────────────────────── dźwięk ─────────────────────────

// Głośność podkładu: ciszej pod lektorem, głośniej w przerwach i na planszy końcowej, wyciszenie na końcu
const glosnoscMuzyki = (t: number, dane: ReklamaDane) => {
  const POD_GLOSEM = 0.2
  const PRZERWA = 0.42
  let g = PRZERWA
  for (const s of dane.sceny) {
    const od = s.tekstOd ?? s.od
    const doo = s.tekstDo ?? s.do
    const k = Math.min(odcinek(t, od - 0.35, od), 1 - odcinek(t, doo, doo + 0.45))
    g = Math.min(g, lerp(PRZERWA, POD_GLOSEM, k))
  }
  return g * odcinek(t, 0, 1.2) * (1 - odcinek(t, dane.koniec - 2.5, dane.koniec))
}

// ───────────────────────── całość ─────────────────────────

export const Tc201Reklama: React.FC<{ dane: ReklamaDane; lektor: string | null; muzyka?: string | null; efekty?: string }> = ({
  dane,
  lektor,
  muzyka,
  efekty = 'wszystkie',
}) => {
  const frame = useCurrentFrame()
  const { fps, width, height } = useVideoConfig()
  const t = frame / fps
  const s = stanKlatki(t, dane)
  // przejście przez czerń przy zmianie strefy + wejście i wyjście filmu
  const czern = Math.max(
    1 - odcinek(t, 0, 0.6),
    interpolate(t, [dane.koniec - 0.6, dane.koniec], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    ...s.start.map((b, n) => (ciecieMiedzy(n) ? Math.max(0, 1 - Math.abs(t - b) / CIECIE) : 0))
  )
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <ThreeCanvas
        flat
        width={width}
        height={height}
        camera={{ fov: FOV, near: 0.01, far: 260, position: [0, 1.5, 10] }}
        gl={{ antialias: false, preserveDrawingBuffer: true }}
      >
        <Scena t={t} s={s} efekty={efekty} />
      </ThreeCanvas>
      <Odczyt t={t} s={s} w={width} h={height} />
      <Plansze
        t={t}
        dane={dane}
        start={s.start}
        tekstPoLewej={UJECIA.map((u) => u.tekstPoLewej)}
        zaciemnienie={UJECIA.map((u) => u.zaciemnienie)}
      />
      <AbsoluteFill style={{ backgroundColor: '#000', opacity: czern }} />
      {lektor && <Audio src={staticFile(lektor)} />}
      {muzyka && <Audio src={staticFile(muzyka)} volume={(f) => glosnoscMuzyki(f / fps, dane)} />}
    </AbsoluteFill>
  )
}
