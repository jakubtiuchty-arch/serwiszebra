import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

// Silnik obrazu: każda klatka to średnia z N próbek. Próbki różnią się chwilą (rozmycie ruchu), kierunkiem światła
// (miękkie cienie), kierunkiem „nieba” (przyciemnienie w zagłębieniach), punktem na soczewce (głębia ostrości)
// i przesunięciem o ułamek piksela (gładkie krawędzie). Zestaw próbek jest stały, więc obraz nie migocze.

export type V3 = [number, number, number]
export type Kadr = {
  poz: V3
  cel: V3
  fov?: number
  /** promień soczewki w cm (0 = wszystko ostre) i punkt ostrości (domyślnie cel) */
  soczewka?: number
  ostrosc?: V3
  gora?: V3
  /** przesunięcie obrazu w dół, jako część wysokości kadru (miejsce na napis u góry) */
  dy?: number
  /** najbliższa rysowana odległość (domyślnie 1 cm) */
  blisko?: number
}
export type Ustawienia = {
  tlo: string
  klucz?: V3
  kluczSila?: number
  cien?: number
  podloga?: boolean
  ekspozycja?: number
  /** siła „nieba” i odbić otoczenia (domyślnie 1,5 i 0,5), np. do ciemnych scen */
  niebo?: number
  otoczenie?: number
  /** obszar liczenia cieni: środek i połowa boku (domyślnie [0, 7, 0] i 26 cm); mniejszy = ostrzejsze cienie na zbliżeniach */
  cienCel?: V3
  cienR?: number
}

const halton = (i: number, b: number) => {
  let f = 1
  let r = 0
  let n = i
  while (n > 0) {
    f /= b
    r += f * (n % b)
    n = Math.floor(n / b)
  }
  return r
}

export type Swiat = {
  scena: THREE.Scene
  kamera: THREE.PerspectiveCamera
  klucz: THREE.DirectionalLight
  niebo: THREE.DirectionalLight
  podloga: THREE.Mesh
}

let rend: THREE.WebGLRenderer | null = null
export const renderer = () => {
  if (!rend) {
    rend = new THREE.WebGLRenderer({ antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
    rend.shadowMap.enabled = true
    rend.shadowMap.type = THREE.PCFShadowMap
    rend.toneMapping = THREE.NoToneMapping
    rend.outputColorSpace = THREE.SRGBColorSpace
    rend.autoClear = true
  }
  return rend
}

export const nowySwiat = (): Swiat => {
  const r = renderer()
  const scena = new THREE.Scene()
  const pm = new THREE.PMREMGenerator(r)
  scena.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture
  scena.environmentIntensity = 0.5
  const kamera = new THREE.PerspectiveCamera(28, 16 / 9, 1, 400)
  const klucz = new THREE.DirectionalLight('#fffaf2', 1.7)
  const niebo = new THREE.DirectionalLight('#eaf2ff', 1.5)
  for (const [l, rozm] of [
    [klucz, 26],
    [niebo, 26],
  ] as [THREE.DirectionalLight, number][]) {
    l.castShadow = true
    l.shadow.mapSize.set(2048, 2048)
    l.shadow.camera.left = -rozm
    l.shadow.camera.right = rozm
    l.shadow.camera.top = rozm
    l.shadow.camera.bottom = -rozm
    l.shadow.camera.near = 1
    l.shadow.camera.far = 160
    l.shadow.bias = -0.0006
    l.shadow.normalBias = 0.05
    scena.add(l, l.target)
  }
  const podloga = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.ShadowMaterial({ color: '#0b1a26', opacity: 0.42 }))
  // podłoga zbiera cień tylko światła głównego (pierwszego); zagłębienie przy podstawie daje osobny cień kontaktowy
  ;(podloga.material as THREE.ShadowMaterial).onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <shadowmask_pars_fragment>', THREE.ShaderChunk.shadowmask_pars_fragment.replace('i < NUM_DIR_LIGHT_SHADOWS', 'i < 1'))
  }
  podloga.rotation.x = -Math.PI / 2
  podloga.receiveShadow = true
  scena.add(podloga)
  return { scena, kamera, klucz, niebo, podloga }
}

let cel: THREE.WebGLRenderTarget | null = null
let suma: THREE.WebGLRenderTarget | null = null
const quad = (() => {
  const s = new THREE.Scene()
  const k = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
  m.frustumCulled = false
  s.add(m)
  return { s, k, m }
})()
const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }'
const matDodaj = new THREE.ShaderMaterial({
  uniforms: { t: { value: null }, w: { value: 1 } },
  vertexShader: VERT,
  fragmentShader: 'uniform sampler2D t; uniform float w; varying vec2 vUv; void main(){ gl_FragColor=vec4(min(texture2D(t,vUv).rgb,vec3(4.))*w,1.); }',
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  blendEquation: THREE.AddEquation,
  depthTest: false,
  depthWrite: false,
  toneMapped: false,
})
// wyjście: do 0,78 wiernie (tło = dokładnie zadany kolor), wyżej łagodne ramię; sRGB i drobny szum przeciw pasom
const matWyjscie = new THREE.ShaderMaterial({
  uniforms: { t: { value: null }, e: { value: 1 } },
  vertexShader: VERT,
  fragmentShader: `uniform sampler2D t; uniform float e; varying vec2 vUv;
    vec3 ramie(vec3 c){ float p=max(c.r,max(c.g,c.b)); if(p<=.78) return c; float d=1.-.78; float n=1.-d*d/(p+d-.78); c*=n/p; return mix(c, vec3(n), smoothstep(1.6,5.,p)*.5); }
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec3 c=ramie(texture2D(t,vUv).rgb*e);
      c=mix(c*12.92, 1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055, step(vec3(.0031308),c));
      c+=(h(gl_FragCoord.xy)+h(gl_FragCoord.xy+17.)-1.)/255.;
      gl_FragColor=vec4(c,1.); }`,
  depthTest: false,
  depthWrite: false,
  toneMapped: false,
})

export function rysuj(
  plotno: HTMLCanvasElement,
  swiat: Swiat,
  t: number,
  poza: (t: number) => { kadr: Kadr; ust: Ustawienia },
  opcje: { w: number; h: number; probki: number; migawka: number }
) {
  const { w, h, probki: N, migawka } = opcje
  const r = renderer()
  r.setPixelRatio(1)
  r.setSize(w, h, false)
  if (!cel || cel.width !== w || cel.height !== h) {
    cel?.dispose()
    suma?.dispose()
    cel = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 })
    r.getContext().getExtension('EXT_float_blend')
    suma = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false })
  }
  r.autoClear = true
  r.setRenderTarget(suma)
  r.setClearColor(0x000000, 1)
  r.clear()
  let eksp = 1
  const kam = swiat.kamera
  for (let i = 0; i < N; i++) {
    const u = (a: number, b: number) => (halton(i + 1, a) + b) % 1
    const { kadr, ust } = poza(t + (u(2, 0) - 0.5) * migawka)
    eksp = ust.ekspozycja ?? 1
    kam.fov = kadr.fov ?? 28
    kam.near = kadr.blisko ?? 1
    kam.aspect = w / h
    kam.position.set(...kadr.poz)
    kam.up.set(...(kadr.gora ?? [0, 1, 0]))
    const ostr = new THREE.Vector3(...(kadr.ostrosc ?? kadr.cel))
    const patrz = new THREE.Vector3(...kadr.cel)
    kam.lookAt(patrz)
    if (kadr.soczewka) {
      // obrót wokół punktu ostrości: punkty w jego płaszczyźnie zostają na miejscu
      const R = Math.sqrt((i + 0.5) / N) * kadr.soczewka
      const a = i * 2.399963
      const prawo = new THREE.Vector3(1, 0, 0).applyQuaternion(kam.quaternion)
      const gora = new THREE.Vector3(0, 1, 0).applyQuaternion(kam.quaternion)
      const przod = new THREE.Vector3(0, 0, -1).applyQuaternion(kam.quaternion)
      const odl = Math.max(1, ostr.clone().sub(kam.position).dot(przod))
      const dx = R * Math.cos(a)
      const dy = R * Math.sin(a)
      kam.position.addScaledVector(prawo, dx).addScaledVector(gora, dy)
      // przesunięcie kadru zamiast obrotu (bez przechyłów)
      const hPol = Math.tan((kam.fov * Math.PI) / 360) * odl
      kam.setViewOffset(w, h, (-dx / (hPol * kam.aspect)) * (w / 2) + u(3, 0) - 0.5, (dy / hPol) * (h / 2) + u(5, 0) - 0.5 - (kadr.dy ?? 0) * h, w, h)
    } else {
      kam.setViewOffset(w, h, u(3, 0) - 0.5, u(5, 0) - 0.5 - (kadr.dy ?? 0) * h, w, h)
    }
    kam.updateProjectionMatrix()
    // światło główne: tarcza o promieniu ok. 5°
    const kl = ust.klucz ?? [16, 46, 38]
    const ra = Math.sqrt(u(7, 0)) * 4.6
    const al = u(2, 0.37) * Math.PI * 2
    const cc = ust.cienCel ?? [0, 7, 0]
    swiat.klucz.target.position.set(...cc)
    swiat.klucz.position.set(cc[0] + kl[0] + ra * Math.cos(al), cc[1] - 7 + kl[1] + ra * 0.4 * Math.sin(al), cc[2] + kl[2] + ra * Math.sin(al))
    const cR = ust.cienR ?? 26
    for (const l of [swiat.klucz, swiat.niebo])
      if (l.shadow.camera.right !== cR) {
        l.shadow.camera.left = l.shadow.camera.bottom = -cR
        l.shadow.camera.right = l.shadow.camera.top = cR
        l.shadow.camera.updateProjectionMatrix()
      }
    swiat.niebo.intensity = ust.niebo ?? 1.5
    swiat.scena.environmentIntensity = ust.otoczenie ?? 0.5
    swiat.klucz.intensity = ust.kluczSila ?? 1.7
    // niebo: kierunki rozłożone równo po półkuli (spirala), zawsze te same
    const z = 1 - (((i * 7 + 3) % N) + 0.5) / N
    const el = Math.sqrt(z)
    const fi = i * 2.399963 + 0.7
    const rr = Math.sqrt(1 - z)
    swiat.niebo.target.position.set(...cc)
    swiat.niebo.position.set(cc[0] + 60 * rr * Math.cos(fi), cc[1] + 60 * Math.max(0.12, el), cc[2] + 60 * rr * Math.sin(fi))
    swiat.podloga.visible = ust.podloga !== false
    ;(swiat.podloga.material as THREE.ShadowMaterial).opacity = ust.cien ?? 0.42
    swiat.scena.background = new THREE.Color(ust.tlo)
    r.setRenderTarget(cel)
    r.render(swiat.scena, kam)
    quad.m.material = matDodaj
    matDodaj.uniforms.t.value = cel.texture
    matDodaj.uniforms.w.value = 1 / N
    r.autoClear = false
    r.setRenderTarget(suma)
    r.render(quad.s, quad.k)
    r.autoClear = true
  }
  quad.m.material = matWyjscie
  matWyjscie.uniforms.t.value = suma!.texture
  matWyjscie.uniforms.e.value = eksp
  r.setRenderTarget(null)
  r.render(quad.s, quad.k)
  const c = plotno.getContext('2d')!
  if (plotno.width !== w) plotno.width = w
  if (plotno.height !== h) plotno.height = h
  c.drawImage(r.domElement, 0, 0)
}

/** Gdzie na ekranie (px) ląduje punkt 3D przy danym kadrze. */
export const naEkran = (kadr: Kadr, p: V3, w = 1920, h = 1080): [number, number] => {
  const k = new THREE.PerspectiveCamera(kadr.fov ?? 28, w / h, 1, 400)
  k.position.set(...kadr.poz)
  k.up.set(...(kadr.gora ?? [0, 1, 0]))
  k.lookAt(new THREE.Vector3(...kadr.cel))
  k.updateMatrixWorld()
  const v = new THREE.Vector3(...p).project(k)
  return [((v.x + 1) / 2) * w, ((1 - v.y) / 2 + (kadr.dy ?? 0)) * h]
}
