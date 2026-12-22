import React from 'react'
import { AbsoluteFill, useCurrentFrame } from 'remotion'
import * as THREE from 'three'
import type { Kadr, V3 } from '../hc100/silnik'
import { k } from '../hc100/wspolne'
import { ciemno } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { EKR, EKR_Z, ET_X, SKOK, SZER, ZLACZA, naPanelu, GILZA, torKalki, type Drukarka, type Wstega } from './model'
import { pas } from './Blado'
import { naloz, wlasne as klejGil } from './Gilotyna'
import { SZ, X_OBOK, ZC, posuwDla, ustawCzujnik } from './MediaOut'
import { Plotno, useZasoby, type Poza } from './Zasoby'
import { otwarta, panel, wBok } from './Zestaw'

// Podkłady do miniatur YouTube serii ZT510: sam element omawiany w filmie, z bliska, bez napisów (klatka = kadr).
// Element stoi po prawej, lewa strona zostaje ciemna i pusta na napis. Wzór: zt411/Miniatury.tsx.

const orb = (cel: V3, d: number, az: number, el: number, fov = 24): Kadr => {
  const a = (az * Math.PI) / 180
  const e = (el * Math.PI) / 180
  return { poz: [cel[0] + d * Math.sin(a) * Math.cos(e), cel[1] + d * Math.sin(e), cel[2] + d * Math.cos(a) * Math.cos(e)], cel, fov, dy: 0 }
}
const TLO = '#0B0D10'
const swiatlo = (cel: V3, r: number, klucz: V3 = [12, 58, 40], sila = 1.8) => ciemno({ tlo: TLO, cienR: r, cienCel: cel, klucz, kluczSila: sila, niebo: 0.9, otoczenie: 0.7 })

/** sam mechanizm: bez obudowy, ścianki, rolki etykiet i taśmy barwiącej */
const bezObudowy = (d: Drukarka) => {
  d.obudowa(false)
  d.czesci.sciana.visible = false
  for (const x of [d.kalka, d.wieszak, d.rolka, d.trzpienie]) x.visible = false
}
/** części mechanizmu nad głowicą (górna rolka taśmy, szczotka): w widoku na czujnik etykiet zasłaniałyby go z góry */
const NAD = new WeakMap<Drukarka, THREE.Object3D[]>()
const nadGlowica = (d: Drukarka) => {
  let g = NAD.get(d)
  if (!g) {
    g = d.mech.children.filter((c) => {
      if (c === d.plyta || !(c instanceof THREE.Mesh || c instanceof THREE.LineSegments)) return false
      c.geometry.computeBoundingBox()
      return c.geometry.boundingBox!.min.y + c.position.y > 30.9
    })
    NAD.set(d, g)
    d.poZeruj.push(() => g!.forEach((c) => (c.visible = true)))
  }
  return g
}
/** etykieta z czarnym pasem i belką: biała linia jest na niej widoczna od razu */
const LINIE = new WeakMap<Drukarka, THREE.Texture>()
const etykietaLinie = (d: Drukarka) => {
  const jest = LINIE.get(d)
  if (jest) return jest
  const SK = 150
  const [W, HH] = [SZER * SK, SKOK * SK]
  const kn = plotno(W, HH)
  const c = kn.getContext('2d')!
  c.fillStyle = '#E7D9B4'
  c.fillRect(0, 0, W, HH)
  const m = 0.2 * SK
  c.save()
  c.shadowColor = 'rgba(70,50,10,.45)'
  c.shadowBlur = 5
  c.fillStyle = '#FBFBF8'
  c.beginPath()
  c.roundRect(m, 0.15 * SK, W - 2 * m, HH - 0.3 * SK, 0.16 * SK)
  c.fill()
  c.restore()
  c.fillStyle = '#15171A'
  const L = m + 0.35 * SK
  const R = W - L
  c.fillRect(L, 0.45 * SK, R - L, 1.45 * SK)
  c.fillStyle = '#FBFBF8'
  c.font = `800 ${0.78 * SK}px InterHC, Inter, Arial, sans-serif`
  c.fillText('PALETA 0417', L + 0.28 * SK, 1.175 * SK + 0.28 * SK)
  c.textAlign = 'right'
  c.fillText('A12', R - 0.28 * SK, 1.175 * SK + 0.28 * SK)
  c.fillStyle = '#15171A'
  const KR: number[] = []
  let x = 11
  for (let i = 0; i < 101; i++) KR.push(1 + ((x = (x * 31 + 17) % 101) % 4))
  const j = (R - L) / KR.reduce((a, b) => a + b, 0)
  let u = L
  KR.forEach((g, i) => {
    if (i % 2 === 0) c.fillRect(u, 2.2 * SK, g * j, 1.85 * SK)
    u += g * j
  })
  c.fillRect(L, 4.35 * SK, R - L, 0.5 * SK)
  const t = tekstura(kn, true)
  LINIE.set(d, t)
  return t
}
const nadruk = (t: Wstega, tx: THREE.Texture) => {
  ;(t as unknown as { matG: THREE.MeshStandardMaterial }).matG.map = tx
}
/** żar albo chłód paska grzejnego od spodu głowicy: brązowy pasek z ciepłym (q > 0) lub zimnym (q < 0) zabarwieniem */
const PASEK = new WeakMap<Drukarka, { m: THREE.ShaderMaterial; g: THREE.Mesh }>()
const pasek = (d: Drukarka, q: number) => {
  let z = PASEK.get(d)
  if (!z) {
    const m = new THREE.ShaderMaterial({
      uniforms: { q: { value: 0 } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float q; varying vec2 vU;
        void main(){ float a = abs(q); float h = a * 1.3 - abs(vU.y - .5) * 1.5; float p = fwidth(h) + .004;
          vec3 c = q > 0. ? vec3(.19, .026, .008) : vec3(.01, .05, .12);
          c = mix(c, q > 0. ? vec3(.5, .05, .012) : vec3(.03, .2, .42), smoothstep(.38 - p, .38 + p, h));
          c = mix(c, q > 0. ? vec3(.86, .2, .014) : vec3(.12, .5, .8), smoothstep(.62 - p, .62 + p, h));
          c = mix(c, q > 0. ? vec3(1., .54, .04) : vec3(.55, .85, 1.), smoothstep(.9 - p, .9 + p, h));
          gl_FragColor = vec4(c, smoothstep(.14 - p, .14 + p, h)); }`,
      transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    })
    const g = new THREE.Mesh(new THREE.PlaneGeometry(SZER + 1.2, 1.25), m)
    g.renderOrder = 3
    d.glowica.add(g)
    const s = g
    d.poZeruj.push(() => (s.visible = false))
    z = { m, g }
    PASEK.set(d, z)
  }
  z.g.visible = true
  z.m.uniforms.q.value = q
  return z.g
}
const samaGlowica = (d: Drukarka) => {
  bezObudowy(d)
  for (const g of [d.mech, d.czujnik, d.prowadnica, d.belka, d.napinacz]) g.visible = false
  d.tasma.g.visible = d.wydruk.g.visible = false
  d.glowica.rotation.x = -0.2
}
const TYL = (cel: V3) => swiatlo(cel, 14, [-26, 46, -54])
const XS = ET_X + SZER / 2

export const MIN510: Record<string, Poza> = {
  // etykiety założone górą zasłaniają czujnik taśmy (czerwone światło pod etykietą), nad nimi taśma barwiąca
  'zt510-ribbon-out': (d) => {
    d.obudowa(false)
    d.czesci.sciana.visible = true
    d.rolka.visible = d.wieszak.visible = false
    d.barwiaca({})
    d.etykiety({ posuw: 0, wystaje: 3, druk: 'kod', ugiecie: 0.8 })
    return { kadr: wBok(orb([5, 32.2, 13], 46, 40, 20, 28), 0.21), ust: swiatlo([4, 31, 12], 16, [26, 60, 44]) }
  },
  // górny czujnik stoi obok etykiet
  'zt510-media-out': (d) => {
    d.obudowa(false)
    d.czesci.sciana.visible = false
    d.rolka.visible = d.wieszak.visible = false
    d.kalka.visible = d.trzpienie.visible = false
    d.odslon(1)
    for (const c of nadGlowica(d)) c.visible = false
    d.etykiety({ posuw: posuwDla(0.5), wystaje: 0.6, druk: 'puste', szer: SZ })
    ustawCzujnik(d, { x: X_OBOK, roz: 0.35, moc: 1, widzi: 0, dol: X_OBOK })
    return { kadr: wBok(orb([7.0, 25.2, ZC + 0.4], 12.5, 24, 27, 28), 0.2), ust: swiatlo([5, 26, 5], 12, [18, 56, 30]) }
  },
  'zt510-head-open': (d) => {
    d.obudowa(false)
    d.czesci.sciana.visible = true
    for (const x of [d.kalka, d.wieszak, d.rolka]) x.visible = false
    otwarta(d, 1)
    d.etykiety({ posuw: 0, wystaje: 1.4, druk: 'kod', ugiecie: 0.8 })
    return { kadr: wBok(orb([5.4, 31.0, 17.5], 30, 32, 7, 28), 0.23), ust: swiatlo([5, 30, 16], 14, [20, 56, 44]) }
  },
  'zt510-blady-wydruk': (d) => {
    bezObudowy(d)
    d.etykiety({ posuw: 22, wystaje: 13, druk: 'kod', ugiecie: 0.7 })
    nadruk(d.wydruk, pas([0.5]))
    return { kadr: wBok(orb([XS, 25.6, 23], 32, 14, 32, 28), 0.23), ust: swiatlo([XS, 26, 21], 15, [10, 58, 46]) }
  },
  'zt510-docisk': (d) => {
    d.obudowa(false)
    d.czesci.sciana.visible = true
    for (const x of [d.kalka, d.wieszak, d.rolka, d.trzpienie]) x.visible = false
    d.etykiety({ posuw: 0, wystaje: 1.2, druk: 'kod', ugiecie: 0.8 })
    return { kadr: wBok(orb([4.4, 32.4, 16], 28, 24, 12, 28), 0.26), ust: swiatlo([4, 31, 15], 13, [16, 58, 40]) }
  },
  'zt510-marszczenie-tasmy': (d) => {
    d.obudowa(false)
    d.rolka.visible = d.wieszak.visible = false
    d.czesci.sciana.visible = true
    d.etykiety({ posuw: 22, wystaje: 13, druk: 'kod', ugiecie: 0.7 })
    d.wydruk.kreski(1, 4.6)
    // fałdy znikają przy linii druku, gdzie głowica trzyma taśmę płasko, a cała taśma stoi tuż przed płytą głowicy (jak w Marszczenie.tsx)
    const T0 = torKalki(3.6, GILZA + 0.12, 0)
    const okno = (s: number) => k(s, T0.druk + 0.3, T0.druk + 1.6) * (1 - k(s, T0.L - 4, T0.L - 1))
    d.barwiaca({ posuw: 8, zm: (s) => 1.15 * (1 - 0.94 * Math.exp(-(((s - T0.druk - 1.05) / 0.8) ** 2))), zwis: (_, s) => -0.28 * okno(s) })
    return { kadr: wBok(orb([XS, 30, 21], 38, 14, 24, 28), 0.2), ust: swiatlo([XS, 30, 19], 15, [12, 60, 46]) }
  },
  'zt510-head-over-temp': (d) => {
    samaGlowica(d)
    const p = pasek(d, 1)
    p.position.set(XS, -1.55, 9.8)
    p.rotation.set(Math.PI / 2, 0, 0)
    return { kadr: wBok(orb([4.6, 30.6, 19], 26, 14, -24, 28), 0.22), ust: ciemno({ tlo: TLO, cienR: 10, cienCel: [4, 30.6, 19], klucz: [14, 16, 50], kluczSila: 1.2, niebo: 0.8, otoczenie: 0.6 }) }
  },
  'zt510-head-cold': (d) => {
    panel(d, ['y', null, null, null, null])
    d.pokaz({ e: 'kom', l: ['HEAD COLD', 'PRINTING HALTED'] })
    return { kadr: wBok(orb(naPanelu(EKR.x + 0.4, EKR.y + 0.9, EKR_Z), 21, 16, 4, 26), 0.24), ust: swiatlo([-8, 34, 24], 10, [10, 60, 60]) }
  },
  'zt510-cut-error': (d) => {
    bezObudowy(d)
    d.etykiety({ wystaje: 0.2, druk: 'puste' })
    d.gilotynaUstaw({ oslona: 1, sruba: 99, noz: 0.62 })
    const w = klejGil(d)
    naloz(w.klej, -9, 99, 1)
    naloz(w.klejG, -9, 99, 1)
    return { kadr: wBok(orb([4.6, 27.4, 22.5], 20, 24, 24, 28), 0.24), ust: swiatlo([4, 27, 22], 12, [12, 56, 52]) }
  },
  'zt510-biale-linie': (d) => {
    bezObudowy(d)
    d.etykiety({ posuw: 2 * SKOK, wystaje: 13, ugiecie: 0.7 })
    nadruk(d.wydruk, etykietaLinie(d))
    d.wydruk.martwe([4], 0.06)
    return { kadr: wBok(orb([XS, 25, 23], 33, 14, 34, 28), 0.23), ust: swiatlo([XS, 26, 21], 15, [10, 58, 46]) }
  },
  'zt510-brak-sieci': (d) => {
    const [x, y, z] = ZLACZA.lan
    d.lan(0.85, false, [[x - 3, y - 7, z - 4], [x - 10, 1, z - 6], [x - 40, 0.5, z - 10]])
    const cel: V3 = [x - 0.6, y - 0.8, z - 2.2]
    return { kadr: wBok(orb(cel, 24, -150, 10, 26), 0.28), ust: TYL(cel) }
  },
  'zt510-out-of-memory': (d) => {
    panel(d, [null, null, null, null, null])
    d.pokaz({ e: 'kom', l: ['OUT OF MEMORY', 'STORING GRAPHIC'] })
    return { kadr: wBok(orb(naPanelu(EKR.x, EKR.y - 1.6, EKR_Z), 25, 10, 14, 26), 0.23), ust: swiatlo([-8, 34, 24], 10, [10, 60, 60]) }
  },
}

export const Miniatury: React.FC<{ probki: number; skala: number }> = ({ probki, skala }) => {
  const f = useCurrentFrame()
  const plan = useZasoby('ZT510', true)
  const K = Object.values(MIN510)
  return <AbsoluteFill style={{ background: TLO }}>{plan && <Plotno plan={plan} t={f} poza={K[f % K.length]} probki={probki} skala={skala} migawka={0} />}</AbsoluteFill>
}
