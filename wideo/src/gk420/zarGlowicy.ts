import * as THREE from 'three'
import type { V3 } from '../hc100/silnik'
import { LIN_T } from './etykiety'
import type { DrukarkaFilm } from './film'
import { MIARY } from './miary'
import { RW, WN } from './wnetrze'
import { bry, type Sprzet } from './Zestaw'

// Żar linii grzejnej GK420/GC420 z bliska (filmy „przegrzana głowica” i „białe linie”): d.zar barwi całą płytkę głowicy,
// a tu świeci tylko sama linia z poświatą. W „t” żar przebija przez cienką taśmę barwiącą, która leży na głowicy.
// Przy zamkniętej klapie to samo światło wychodzi wąskim paskiem ze szczeliny wylotu.

/** dokładne miejsce linii grzejnej przy otwartej klapie (x = cm od osi) */
export const liniaGrzejna = (H: Sprzet, x = 0): V3 => {
  const { Z } = bry(H.odm)
  const L = LIN_T[H.odm]
  const N = WN[H.odm]
  if (H.t) return [x, L[1] / 10 - 0.025, Z(L[0])]
  return H.naKlapie([x, (N.wal[1] + RW[H.odm] + 0.35) / 10, Z(N.wal[0])])
}

const plaszcz = (w: number, h: number, core: number, mgla: number, brzeg: number) => {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
      uniforms: { q: { value: 0 }, s: { value: new THREE.Vector2(w, h) }, c: { value: new THREE.Vector3(core, mgla, brzeg) }, a: { value: 1 }, x: { value: new THREE.Vector2(-99, 99) } },
      vertexShader: 'varying vec2 v; uniform vec2 s; void main(){ v = (uv - .5) * s; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `
        varying vec2 v; uniform float q; uniform vec2 s; uniform vec3 c; uniform float a; uniform vec2 x;
        void main(){
          float e = max(0., abs(v.x) - (s.x * .5 - c.z)) ;
          float l = length(vec2(e, v.y));
          float rd = exp(-pow(abs(v.y) / (c.x * (.55 + .45 * q)), 2.)) * (1. - smoothstep(0., c.z * .5, e));
          float ha = exp(-l / (c.y * (.35 + .65 * q))) * (1. - smoothstep(.72, 1., abs(v.y) / (s.y * .5))) * (1. - smoothstep(.6, 1., e / c.z));
          float g = clamp(q * (.62 * ha + rd), 0., 1.6);
          vec3 k = mix(vec3(.94, .27, .02), vec3(1., .42, .03), smoothstep(.12, .55, g));
          k = mix(k, vec3(1., .74, .18), smoothstep(.6, 1.05, g));
          k = mix(k, vec3(1., .96, .78), smoothstep(1.1, 1.5, g));
          float o = clamp(g * 1.45, 0., 1.) * a * smoothstep(x.x - .1, x.x + .1, v.x) * (1. - smoothstep(x.y - .1, x.y + .1, v.x));
          gl_FragColor = vec4(pow(k, vec3(2.2)), o);
          #include <colorspace_fragment>
        }`,
    })
  )
  m.renderOrder = 5
  m.castShadow = m.receiveShadow = false
  m.visible = false
  m.frustumCulled = false
  return m
}
type Zar = { linia: THREE.Mesh; aura: THREE.Mesh; wylot: THREE.Mesh }
const ZARY = new WeakMap<DrukarkaFilm, Zar>()
const zary = (d: DrukarkaFilm): Zar => {
  const j = ZARY.get(d)
  if (j) return j
  const t = d.typ === 't'
  const Z = d.b.Z
  const rodzic: THREE.Object3D = t ? d.w.wozek!.children[0] : d.klapaW
  const linia = plaszcz(11.6, 1.5, 0.075, 0.34, 0.75)
  const aura = plaszcz(17, 6.4, 0.02, 1.15, 3.2)
  const L = LIN_T[d.odm]
  const N = WN[d.odm]
  const W = MIARY[d.odm].WYL
  const y = (N.wal[1] + RW[d.odm] + 0.35) / 10
  if (t) {
    linia.position.set(-0.05, L[1] / 10 - 0.025, Z(L[0]) + 0.2)
    aura.position.set(-0.05, L[1] / 10 - 0.025, Z(L[0]) + 1.1)
  } else {
    linia.position.set(-0.05, y - 0.03, Z(N.wal[0]))
    aura.position.set(-0.05, y - 0.9, Z(N.wal[0]))
    linia.rotation.x = aura.rotation.x = Math.PI / 2
  }
  rodzic.add(linia, aura)
  const wylot = plaszcz(12.4, 3.2, 0.09, 0.42, 1.1)
  wylot.position.set(0, W[1] + 0.04, W[2] + 0.12)
  d.g.add(wylot)
  const n = { linia, aura, wylot }
  d.poZeruj.push(() => {
    linia.visible = aura.visible = wylot.visible = false
    ;(linia.material as THREE.ShaderMaterial).uniforms.x.value.set(-99, 99)
  })
  ZARY.set(d, n)
  return n
}
const ustaw = (m: THREE.Mesh, q: number, a = 1) => {
  const u = (m.material as THREE.ShaderMaterial).uniforms
  m.visible = q > 0.004 && a > 0.004
  u.q.value = q
  u.a.value = a
}
/** żar linii grzejnej 0..1 (widoczny przy otwartej klapie); aura = poświata przed głowicą 0..1; x0..x1 = odcinek linii (cm od osi) */
export const zarGlowicy = (d: DrukarkaFilm, q: number, o: { aura?: number; x0?: number; x1?: number } = {}) => {
  const z = zary(d)
  ustaw(z.linia, q)
  ustaw(z.aura, q, 0.5 * (o.aura ?? 1))
  ;(z.linia.material as THREE.ShaderMaterial).uniforms.x.value.set(o.x0 ?? -99, o.x1 ?? 99)
}
/** światło żaru wychodzące ze szczeliny wylotu przy zamkniętej klapie, 0..1 */
export const zarWylotu = (d: DrukarkaFilm, q: number) => ustaw(zary(d).wylot, q, 0.95)
