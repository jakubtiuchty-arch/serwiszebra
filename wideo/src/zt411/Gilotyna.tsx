import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { plotno, tekstura } from '../zt231/model'
import { CZERW, bieg, czerwono, jasno, lot, type Kl } from '../zt231/Film'
import type { StanEkranu } from './ekrany'
import { EKR, EKR_Z, ET_X, SKOK, SZER, SZER_W, ZLACZA, tor, type Drukarka } from './model'
import { ZIEL, ZOLTE, cien, ekranPoWlaczeniu, haslo, odlec, oknoSlowa, otwarta, panel, poWlaczeniu, scenaKoncowa, tylkoPustka, utworzFilm, zalane, type Budowa, type Koniec, type St } from './Zestaw'
import type { Poza } from './Zasoby'

// „Cutter Error” na ZT411 i ZT421 (port filmu ZT231): ostrze gilotyny stanęło na drodze etykiet.
// Motyw: cięcie. Każde przejście to jedno proste cięcie kadru: dolna część starej sceny spada, pod nią jest już nowa.
// Gdy ostrze się zacina, kadr też zostaje przecięty tylko do połowy i wisi, aż drukarka zostanie wyłączona.
// Gilotyna ZT411 wg instrukcji: moduł przed wałkiem, osłona z przodu na śrubie radełkowanej, ostrze w kształcie V (ostrzem w dół).
// ZT421: moduł i ostrze szersze o H.W, etykieta 10,6 cm; kadry ogólne odsuwają się o F, zbliżenia jadą wzdłuż dłuższego ostrza.

const ALERT: StanEkranu = { e: 'alert', tyt: 'Cutter Error', l: ['A cutter error occurred.', 'Restart the printer.'], kol: 'r' }
/** wysokość zablokowanego ostrza (0 = w górze, 1 = cięcie): ostrze przecięło część etykiety i stoi */
const ZACIETE = 0.6
/** etykiety przechodzą przez gilotynę prosto (bez zwisu), inaczej wbijałyby się w dolną listwę osłony */
const UG = 0.1
/** płaszczyzna ostrza (przednia ściana noża) */
const Z_NOZ = 22.42
const S_TNIJ = (() => {
  let s = 0
  while (tor(s, UG)[0] < Z_NOZ - 0.06) s += 0.01
  return s
})()
/** wysokość etykiety przy ostrzu */
const Y_ET = tor(S_TNIJ, UG)[1]

// ───────────────────────── geometria noża (jak w modelu: d.gilotyna) ─────────────────────────

/** XL..XP = krawędź tnąca, XS = czubek V; kr(x) = wysokość krawędzi nad czubkiem (układ noża) */
const geo = (W: number) => {
  const x0 = -3.3
  const x1 = 12.0 + W
  const XL = x0 + 0.6
  const XP = x1 - 0.6
  const XS = (x0 + x1) / 2
  return { x0, x1, XL, XP, XS, kr: (x: number) => (0.35 * Math.abs(x - XS)) / (XS - XL) }
}
/** krawędź noża w świecie przy położeniu noz (0..1) */
const krawedz = (W: number, x: number, noz: number) => 17.15 + geo(W).kr(x) - 0.8 * noz

// ───────────────────────── własne części: warstwy na ostrzu, przezroczysta osłona, rolka ─────────────────────────

const N_WAR = 140
const N_PRZ = 14
const OLEJ = '#F3E9CF'
type Wlasne = { noz: THREE.Group; os: THREE.Group; sruba: THREE.Mesh; srubaZ: number; olej: THREE.Mesh; mokre: THREE.Mesh; klej: THREE.Mesh; kropla: THREE.Mesh; rolka: THREE.Group; szyba: (kryc: number) => void }
const WL = new WeakMap<Drukarka, Wlasne>()
const wlasne = (d: Drukarka): Wlasne => {
  const jest = WL.get(d)
  if (jest) return jest
  const G = geo(d.W)
  const [noz, os] = d.gilotyna.children.filter((c) => (c as THREE.Group).isGroup) as THREE.Group[]
  const sruba = os.children.find((m) => (m as THREE.Mesh).isMesh && ((m as THREE.Mesh).geometry as THREE.BufferGeometry).type === 'CylinderGeometry') as THREE.Mesh
  const srubaZ = sruba.position.z
  /** pasek wzdłuż krawędzi tnącej na przedniej ścianie noża (układ noża: czubek V w y = 0, ściana z = 0,12) */
  const pasek = (z: number, wys: number, kol: (q: number) => [number, number, number, number] | null) => {
    const g = new THREE.BufferGeometry()
    const P: number[] = []
    const K: number[] = []
    const UV: number[] = []
    const I: number[] = []
    for (let i = 0; i <= N_WAR; i++) {
      const x = lerp(G.XL, G.XP, i / N_WAR)
      for (let j = 0; j <= N_PRZ; j++) {
        const q = j / N_PRZ
        P.push(x, G.kr(x) + 0.04 + wys * q, z + 0.05 * Math.sin(Math.PI * q))
        K.push(...(kol(q) ?? [1, 1, 1, 1]))
        UV.push(i / N_WAR, q)
      }
      if (i < N_WAR)
        for (let j = 0; j < N_PRZ; j++) {
          const a = i * (N_PRZ + 1) + j
          const b = a + N_PRZ + 1
          I.push(a, b, a + 1, a + 1, b, b + 1)
        }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(K, 4))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2))
    g.setIndex(I)
    g.computeVertexNormals()
    return g
  }
  // ciecz widać po błysku, nie po kolorze: przezroczysta warstwa z białą smugą
  const ciecz = (q: number): [number, number, number, number] => {
    const bl = Math.exp(-(((q - 0.3) / 0.08) ** 2))
    const br = 0.5 * k(q, 0.8, 0.97) * (1 - k(q, 0.97, 1))
    return [1 - 0.35 * br, 1 - 0.4 * br, 1 - 0.5 * br, clamp01(0.24 + 0.76 * bl + br)]
  }
  const warstwa = (kolor: string, z: number) => {
    const m = new THREE.Mesh(pasek(z, 0.58, ciecz), new THREE.MeshPhysicalMaterial({ color: kolor, vertexColors: true, transparent: true, opacity: 0, roughness: 0.04, clearcoat: 1, depthWrite: false }))
    m.renderOrder = 3
    m.visible = false
    noz.add(m)
    return m
  }
  const olej = warstwa(OLEJ, 0.135)
  const mokre = warstwa('#DCEFF7', 0.14)
  // klej z etykiet: matowe, żółtawe plamy tuż nad krawędzią
  const kk = plotno(2048, 128)
  {
    const c = kk.getContext('2d')!
    let l = 29
    const los = () => (l = (l * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 230; i++) {
      // skupiska plam z przerwami: klej zbiera się tam, gdzie ostrze cięło
      const x = (Math.floor(los() * 9) + 0.5 + 0.55 * (los() - 0.5)) * (2048 / 9)
      const y = 128 * (0.12 + 0.62 * los() ** 1.8)
      const r = 6 + 26 * los() ** 2
      const gr = c.createRadialGradient(x, y, 0, x, y, r)
      const a = 0.3 + 0.45 * los()
      gr.addColorStop(0, `rgba(176,146,92,${a})`)
      gr.addColorStop(0.65, `rgba(176,146,92,${a * 0.55})`)
      gr.addColorStop(1, 'rgba(176,146,92,0)')
      c.fillStyle = gr
      c.save()
      c.translate(x, y)
      c.scale(2.4, 1)
      c.translate(-x, -y)
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
      c.restore()
    }
  }
  const klej = new THREE.Mesh(pasek(0.128, 0.62, () => null), new THREE.MeshStandardMaterial({ map: tekstura(kk), transparent: true, roughness: 0.75, depthWrite: false }))
  klej.renderOrder = 2
  klej.visible = false
  noz.add(klej)
  const kropla = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), new THREE.MeshPhysicalMaterial({ color: OLEJ, roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.5 }))
  kropla.visible = false
  noz.add(kropla)
  // rolka etykiet, która toczy się obok drukarki (kopia rolki z modelu, czołem do widza)
  const rolka = new THREE.Group()
  {
    const r = d.rolka.clone(true)
    r.position.set(0, 0, 0)
    r.rotation.set(0, 0, 0)
    r.scale.set(d.SZ / SZER, 1, 1)
    const box = new THREE.Box3().setFromObject(r)
    r.position.x = -(box.min.x + box.max.x) / 2
    const o = new THREE.Group()
    o.add(r)
    rolka.add(o)
    rolka.rotation.y = -Math.PI / 2
    rolka.visible = false
    d.g.add(rolka)
  }
  // radełko na łbie śruby: widać, że się kręci
  {
    const mr = new THREE.MeshStandardMaterial({ color: '#8E959A', metalness: 0.8, roughness: 0.4 })
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.4, 0.07), mr)
      r.position.set(0.415 * Math.cos(a), 0, 0.415 * Math.sin(a))
      r.rotation.y = -a
      r.castShadow = true
      sruba.add(r)
    }
    const sz = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.09), new THREE.MeshStandardMaterial({ color: '#2A2D30', roughness: 0.6 }))
    sz.position.y = 0.23
    sruba.add(sz)
  }
  // osłona i śruba: te same bryły z przezroczystymi kopiami materiałów
  const siatki: { m: THREE.Mesh; a: THREE.Material; b: THREE.Material }[] = []
  os.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const b = (m.material as THREE.Material).clone()
    b.transparent = true
    b.depthWrite = false
    siatki.push({ m, a: m.material as THREE.Material, b })
  })
  const szyba = (kryc: number) =>
    siatki.forEach((s) => {
      if (!s.m.visible && s.m !== sruba) return
      s.m.material = kryc < 0.995 ? s.b : s.a
      s.b.opacity = kryc
      s.m.castShadow = kryc > 0.6
    })
  // ostrze trochę ciemniejsze i mniej lustrzane niż w modelu, żeby jego krawędź odcinała się od jasnej obudowy
  const klinga = noz.children.find((m) => (m as THREE.Mesh).isMesh) as THREE.Mesh
  klinga.material = new THREE.MeshPhysicalMaterial({ color: '#AEB8BE', metalness: 0.55, roughness: 0.3, clearcoat: 0.5 })
  const w: Wlasne = { noz, os, sruba, srubaZ, olej, mokre, klej, kropla, rolka, szyba }
  d.poZeruj.push(() => {
    for (const m of [olej, mokre, klej, kropla, rolka]) m.visible = false
    os.position.set(0, 0, 0)
    sruba.position.z = srubaZ
    sruba.rotation.y = 0
    sruba.visible = true
    szyba(1)
  })
  WL.set(d, w)
  return w
}
/** gilotyna: noz 0..1, osłona: o = przesunięcie (0 = na miejscu; > 1 odlatuje w górę poza kadr), sr = wykręcenie śruby (cm) */
const gil = (d: Drukarka, noz: number, o = 0, sr = 0) => {
  d.gilotynaUstaw({ noz })
  const w = wlasne(d)
  // najpierw 2,5 cm do przodu (z kołków), potem do góry
  const z = 2.6 * k(o, 0, 0.35, IO)
  const y = 60 * k(o, 0.3, 1, IN)
  w.os.position.set(0, y, z)
  w.os.visible = o < 0.999
  w.sruba.position.z = w.srubaZ + sr
  w.sruba.rotation.y = sr * 9
  w.sruba.visible = sr < 30
  return w
}
/** warstwa na ostrzu na odcinku od xa do xb */
const naloz = (W: number, m: THREE.Mesh, xa: number, xb: number, kryc: number) => {
  const G = geo(W)
  const i = (x: number) => Math.round(clamp01((x - G.XL) / (G.XP - G.XL)) * N_WAR)
  const [a, b] = [i(xa), i(xb)]
  m.visible = b > a && kryc > 0.005
  m.geometry.setDrawRange(a * 6 * N_PRZ, (b - a) * 6 * N_PRZ)
  const mt = m.material as THREE.MeshStandardMaterial
  mt.opacity = kryc
}
/** patyczek dotyka ostrza w miejscu x; od = odległość od ostrza (cm); trzonek w lewo, w górę i do widza */
const KIER = new THREE.Vector3(-0.55, 0.45, 0.7).normalize()
const patyk = (d: Drukarka, x: number, noz: number, od: number, dy = 0, kiw = 0) => {
  d.patyczek.visible = true
  const y = krawedz(d.W, x, noz) + 0.3 + dy
  d.patyczek.position.set(x + KIER.x * (0.75 + od), y + KIER.y * (0.75 + od), Z_NOZ + 0.02 + KIER.z * (0.75 + od))
  d.patyczek.rotation.set(-0.569, -0.582 + kiw, 0)
}

// ───────────────────────── etykiety: wysuw, cięcie, odcięty kawałek ─────────────────────────

/** ostrze przy cięciach w chwilach C (0..1) */
const ostrze = (t: number, C: number[]) => C.reduce((m, c) => Math.max(m, k(t, c - 0.07, c, IN) * (1 - k(t, c + 0.1, c + 0.22))), 0)
/** długość wysunięcia za linią cięcia w chwili t; po każdym cięciu od nowa */
const wysuw = (t: number, C: number[], a: number, dl = SKOK) => {
  let p = a
  for (const c of C) {
    if (t < c) return dl * k(t, p, c - 0.07, Easing.bezier(0.3, 0, 0.5, 1))
    p = c + 0.16
  }
  return 0
}
/** etykieta przed gilotyną: w = ile cm za ostrzem */
const przedNozem = (d: Drukarka, w: number, druk: 'druk' | 'adres' = 'druk') => d.etykiety({ posuw: S_TNIJ + w + 2 * SKOK, wystaje: S_TNIJ + w, druk, ugiecie: UG })
/** odcięty kawałek etykiety: zsuwa się z gilotyny i spada na blat przed drukarką */
const kawalek = (d: Drukarka, i: number, dt: number, bok = 0) => {
  const g = d.tasmy[i]
  g.g.visible = dt >= 0
  if (dt < 0) return
  const dl = SKOK
  const sm = S_TNIJ + dl / 2
  const [zc, yc] = tor(sm, UG)
  const LAD = 0.34 // po tylu sekundach leży na blacie
  const u = Math.min(dt, LAD)
  const y = dt < LAD ? lerp(yc, 0.12 + 0.03 * i, (u / LAD) ** 2) : 0.12 + 0.03 * i
  const z = zc + 26 * u + 3 * (1 - Math.exp(-Math.max(0, dt - LAD) * 14))
  const pl = k(dt, 0.05, LAD)
  const a = -0.7 * Math.sin(Math.PI * clamp01(u / LAD))
  g.g.position.x = bok * u * 14
  g.ustaw(S_TNIJ, S_TNIJ + dl, (s) => {
    const [z1, y1] = tor(s, UG)
    const [rz, ry] = [lerp(z1 - zc, s - sm, pl), lerp(y1 - yc, 0, pl)]
    return [z + rz * Math.cos(a) - ry * Math.sin(a), y + rz * Math.sin(a) + ry * Math.cos(a)]
  }, ET_X, S_TNIJ + dl, 'druk', d.SZ)
}
/** praca gilotyny: etykiety wychodzą, w chwilach C są odcinane i spadają; zwraca położenie ostrza */
const praca = (d: Drukarka, t: number, C: number[], a: number) => {
  przedNozem(d, wysuw(t, C, a))
  const byly = C.filter((c) => c <= t)
  byly.slice(-3).forEach((c, j) => {
    const nr = byly.length - Math.min(3, byly.length) + j
    kawalek(d, nr % 3, t - c, ((nr * 7) % 5) / 5 - 0.4)
  })
  return ostrze(t, C)
}
/** etykieta zatrzymana na ostrzu: napęd próbuje ją przesunąć i odpuszcza; zwraca położenie ostrza */
const W_ZAC = 4.4
const zaciete = (d: Drukarka, t: number, od: number, szarp: number[] = []) => {
  const p = szarp.reduce((s, x) => s + 0.3 * k(t, x, x + 0.1) * (1 - k(t, x + 0.12, x + 0.3)), 0)
  przedNozem(d, W_ZAC + p + 0.05 * drga(t, od, 14, 9))
  return ZACIETE + 0.04 * drga(t, od, 13, 8) + szarp.reduce((s, x) => s + 0.04 * drga(t, x, 15, 12), 0)
}

// ───────────────────────── cięcie kadru ─────────────────────────

type Ciecie = { x?: number; y: number; kat: number }
const pas = (l: Ciecie, dol: boolean) => {
  const { x = 960, y, kat } = l
  const a = (kat * Math.PI) / 180
  const [c, s] = [Math.cos(a), Math.sin(a)]
  const R = 3200
  const z = dol ? R : -R
  const P = [[x - R * c, y - R * s], [x + R * c, y + R * s], [x + R * c - z * s, y + R * s + z * c], [x - R * c - z * s, y - R * s + z * c]]
  return `M${P.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`
}
/** linia ostrza przebiegająca przez kadr: f0..f1 = odcinek od prawego brzegu (0) do lewego (1) */
const Kreska: React.FC<{ l: Ciecie; f0: number; f1: number; kryc?: number; zLewej?: boolean }> = ({ l, f0, f1, kryc = 1, zLewej }) => {
  const { x = 960, y, kat } = l
  const a = (kat * Math.PI) / 180
  const R = 1180
  const p = (f: number) => [x + R * (zLewej ? 2 * f - 1 : 1 - 2 * f) * Math.cos(a), y + R * (zLewej ? 2 * f - 1 : 1 - 2 * f) * Math.sin(a)]
  const [x0, y0] = p(f0)
  const [x1, y1] = p(f1)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: kryc }}>
      <line x1={x0} y1={y0} x2={x1} y2={y1} stroke="#FFFFFF" strokeWidth={10} />
    </svg>
  )
}
/** Stara scena rozcięta prostą linią w chwili t: dolna część spada, górna ucieka w górę. Wywołać zaraz po dodaniu nowej sceny. */
const przetnij = (B: Budowa, t: number, stara: Poza, l: Ciecie, o: { obrot?: number; zLewej?: boolean; od?: number; g?: number } = {}) => {
  const { obrot = 7, zLewej, od = 0, g = 0.8 } = o
  const a = (l.kat * Math.PI) / 180
  const pocz = `${l.x ?? 960}px ${l.y}px`
  const DL = 0.52
  B.ujecie({
    od: t,
    doo: t + DL,
    sc: () => pas(l, false),
    poza: stara,
    styl: (tt) => {
      const x = k(tt, t + 0.05, t + DL, Easing.in(Easing.poly(2.4)))
      return { transform: `translate(${(1500 * x * Math.sin(a)).toFixed(1)}px,${(-1500 * x * Math.cos(a)).toFixed(1)}px)` }
    },
  })
  B.ujecie({
    od: t,
    doo: t + DL,
    sc: () => pas(l, true),
    poza: stara,
    styl: (tt) => {
      const x = k(tt, t, t + DL, Easing.in(Easing.quad))
      return { transformOrigin: pocz, transform: `translate(0px,${(14 * k(tt, t, t + 0.05) + 1500 * x).toFixed(1)}px) rotate(${(obrot * x).toFixed(2)}deg)` }
    },
  })
  B.N.push({ od: t - 0.1, doo: t + 0.1, el: (tt) => <Kreska l={l} f0={od} f1={lerp(od, 1, k(tt, t - 0.1, t, (v) => v))} kryc={1 - k(tt, t + 0.02, t + 0.1)} zLewej={zLewej} /> })
  B.dz('ciecie', t, g)
}
/** Kadr przecięty tylko do połowy: prawa dolna część zwisa i drży. Od chwili od do chwili doo, wtedy ma go dociąć przetnij(). */
const polciecia = (B: Budowa, st: number, od: number, doo: number, poza: Poza, P: (t: number) => [number, number], kolor: string) => {
  const kat = (t: number) => (3.4 * k(t, od, od + 0.16, OUT) + 0.9 * drga(t, od + 0.04, 5, 5) + 0.12 * Math.sin(t * 2.3)) * (1 - k(t, doo - 0.2, doo - 0.1, IN))
  B.ujecie({
    od,
    doo,
    poza,
    sc: (t) => {
      const [x, y] = P(t)
      return `M${x} ${y}H2000V1180H${x}Z`
    },
    styl: (t) => ({ transformOrigin: `${P(t)[0]}px 0px`, transform: `skewY(${kat(t).toFixed(3)}deg)` }),
  })
  B.N.push({
    od,
    doo,
    el: (t) => {
      const [x, y] = P(t)
      const h = Math.tan((Math.max(0, kat(t)) * Math.PI) / 180) * (1920 - x)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          <path d={`M${x} ${y}L1921 ${y - 0.5}V${y + h + 0.5}Z`} fill={kolor} />
        </svg>
      )
    },
  })
  // ostrze wjeżdża z prawej i staje w połowie drogi
  B.N.push({
    od: st - 0.1,
    doo: od + 0.02,
    el: (t) => {
      const [x, y] = P(t)
      return <Kreska l={{ x: 960, y, kat: 0 }} f0={0} f1={((2140 - x) / 2360) * k(t, st - 0.1, st, (v) => v)} kryc={1 - k(t, od - 0.1, od)} />
    },
  })
}

/** krawędź ostrza narysowana na wierzchu: etykieta i osłona jej nie zasłaniają */
const obrys = (B: Budowa, a: number, b: number, noz: number) => {
  const G = geo(B.H.W)
  B.N.push({
    od: a,
    doo: b,
    el: (t, c) => {
      const P = [G.XL, G.XS, G.XP].map((x) => naEkran(c, [x, krawedz(B.H.W, x, noz), Z_NOZ + 0.02]))
      const dd = `M${P.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`
      const u = k(t, a, a + 0.4, IO)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, b - 0.14, b) }}>
          {[['#FFFFFF', 18], [CZERW, 9]].map(([kol, g]) => (
            <path key={kol} d={dd} pathLength={1} fill="none" stroke={kol as string} strokeWidth={g} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${u} 1.2`} opacity={u > 0 ? 1 : 0} />
          ))}
        </svg>
      )
    },
  })
}

/** mechanizm bez obudowy, ze ścianką */
const bezObudowy = (d: Drukarka) => {
  d.obudowa(false)
  d.czesci.sciana.visible = true
}
const bezPradu = (d: Drukarka) => {
  panel(d, [null, null, null, null, null])
  d.pokaz(null, 0)
}

// gniazdko za drukarką (lico patrzy do tyłu i w lewo, w stronę kamery stojącej za drukarką) i kabel do niego
const GN: V3 = [-40, 12, -44]
const GN_K = (-160 * Math.PI) / 180
const kabel = (d: Drukarka, wys: number) => {
  const v = [Math.sin(GN_K), Math.cos(GN_K)]
  d.dod.sciana(GN, GN_K)
  d.dod.zasilanie(1, { poz: [GN[0] + v[0] * (wys - 1.45), GN[1] - 0.03 * wys * wys, GN[2] + v[1] * (wys - 1.45)], obrY: GN_K, obrX: -0.025 * wys }, [[-8.6, 12, -33], [-6.6, 2.6, -37], [-8, 0.55, -44], [-19, 0.55, -52], [-29, 0.55, -55], [-38 + 0.5 * wys, 0.8, -55 - 0.5 * wys]])
}
const SW = ZLACZA.wlacznik

const gilotyna = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED, W } = H
  const F = H.z421 ? 1.12 : 1
  const G = geo(W)
  const SZ = SZER_W[H.w]
  const ZLE: St[] = ['r', null, null, null, null]
  const OK: St[] = ['g', null, null, null, null]
  /** środek etykiety w poprzek i miejsce, w które patrzy kamera przy gilotynie */
  const XE = ET_X + SZ / 2
  const XC = (XE + G.XS) / 2
  const OSTRZE: V3 = [XE, 17.3, Z_NOZ]

  // ═════ 1. Ostrze tnie w rytm, trzecie cięcie rozcina też kadr; potem staje w połowie ═════
  const C1 = [0.5, 1.0, 1.5]
  const C2 = [2.5, 3.0]
  const ZAM = 2.0
  const ALARM = T(1, 'cutter') - 0.36
  const kA: Kl[] = [
    { t: 0, az: 54, el: 24, d: 27 * F, cel: [XC, 17.0, 22.4], fov: 30 },
    { t: 0.5, az: 44, el: 18, d: 22 * F, cel: [XC, 17.2, 22.6], fov: 30 },
    { t: 1.0, az: 32, el: 15, d: 21 * F, cel: [XC, 17.3, 22.6], fov: 30 },
    { t: 1.6, az: 24, el: 14, d: 23 * F, cel: [XC + 0.3, 17.3, 22.6], fov: 30 },
  ]
  const pA: Poza = (d, t) => {
    bezObudowy(d)
    const noz = praca(d, t, C1, -0.02)
    gil(d, noz, 2)
    panel(d, [null, null, null, null, null])
    const c = lot(t, kA)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  const s2 = S(2)
  const s3 = S(3)
  const ost2 = T(2, 'ostrze')
  const CIECIE3 = s3 - 0.02
  const MAK = { el: 13, cel: [XE + 0.4, 17.4, 22.8] as V3, fov: 30 }
  const kB: Kl[] = [
    { t: 1.45, az: 40, el: 17, d: 48 * F, cel: [XC, 18, 16], fov: 28 },
    { t: ZAM, az: 20, el: 8, d: 96 * F, cel: [W / 2, 20.5, 3], fov: 28 },
    { t: ALARM, az: 1, el: 5, d: 116 * F, cel: [W / 2, 23.4, 1], fov: 28 },
    { t: s2 + 0.1, az: -6, el: 5, d: 112 * F, cel: [W / 2, 23.4, 1], fov: 28 },
    { t: T(2, 'zatrzymało') + 0.1, ...MAK, az: 34, d: 24 },
    { t: T(2, 'drukarka') - 0.1, ...MAK, az: 16, d: 19 },
    { t: T(2, 'czeka') + 0.1, az: -8, el: 4, d: 30, cel: [EKR.x + 0.5, EKR.y - 1.6, EKR_Z], fov: 27 },
    { t: s3, az: 3, el: 4, d: 26, cel: [EKR.x + 0.5, EKR.y - 1.8, EKR_Z], fov: 27 },
  ]
  const ref1 = lot(ALARM + 0.45, kB, { dryf: 0 })
  const s1 = haslo({ tx: 'CUTTER ERROR', ref: ref1, szer: 0.8 })
  const WYJ = s2 + 0.22
  // kiedy osłona robi się przezroczysta, żeby było widać ostrze
  const [ms0, ms1] = [ost2 - 0.05, T(2, 'drukarka')]
  const szarp = [T(2, 'zatrzymało') + 0.06, T(2, 'na'), T(2, 'etykiet') + 0.1]
  const ostC2 = C2[C2.length - 1] + 0.16
  const pB = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, kB)
    odlec(d, 1 - k(t, 1.4, ZAM + 0.03, (v) => v))
    if (t < 1.42) d.czesci.sciana.visible = true
    // osłona wjeżdża razem z obudową
    const os = 2 * (1 - k(t, 1.5, ZAM, IN))
    let noz: number
    if (t < ostC2) noz = praca(d, t, C2, ZAM - 0.1)
    else if (t < ALARM - 0.1) {
      // ostatnia etykieta wychodzi, nóż schodzi i staje w połowie
      przedNozem(d, W_ZAC * k(t, ostC2, ALARM - 0.14, Easing.bezier(0.3, 0, 0.5, 1)))
      noz = ZACIETE * k(t, ALARM - 0.19, ALARM - 0.1, IN)
    } else noz = zaciete(d, t, ALARM, szarp)
    gil(d, noz, os).szyba(1 - 0.84 * k(t, ms0, ms0 + 0.35) * (1 - k(t, ms1, ms1 + 0.3)))
    panel(d, t < ALARM ? OK : ZLE)
    d.pokaz(t < ALARM ? { e: 'home', stan: 'idle' } : ALERT)
    s1(d, c, oknoSlowa(t, ALARM + 0.24, WYJ), '#FFFFFF', { dy: -0.9 * (1 - k(t, ALARM + 0.24, ALARM + 0.5, OUT)) })
    return c
  }
  const pBj: Poza = (d, t) => { const c = pB(d, t); return { kadr: c, ust: jasno(cien(c)) } }
  const pBc: Poza = (d, t) => { const c = pB(d, t); return { kadr: c, ust: czerwono(cien(c)) } }
  B.ujecie({ od: 0, poza: pA })
  B.ujecie({ od: 1.5, poza: pBj })
  B.ujecie({ od: ALARM, krag: { p: H.EKR, dl: 0.25 }, poza: pBc })
  przetnij(B, 1.5, pA, { y: 560, kat: -5 }, { obrot: 6 })
  // pęknięcie kadru leży na wysokości ostrza i kończy się przy brzegu etykiety; przy zbliżeniu odsuwa się na bok
  const P1 = (t: number): [number, number] => {
    const [px, py] = naEkran(lot(Math.min(t, WYJ), kB), [ET_X + SZ + 1.2, Y_ET, 24.3])
    const u = k(t, WYJ - 0.1, WYJ + 0.6)
    return [lerp(px, 1560, u), lerp(py, 800, u)]
  }
  polciecia(B, ALARM, ALARM + 0.35, CIECIE3, pBc, P1, TLO)
  for (const c of [0.5, 1.0]) B.dz('ciecie', c, 0.3)
  B.dz('druk', 0.02, 0.35, { dl: 1.4 })
  B.dz('uderzenie', ZAM, 0.5)
  B.dz('druk', ZAM, 0.35, { dl: 0.42 })
  for (const c of C2) B.dz('ciecie', c, 0.25)
  B.dz('klik', ALARM, 0.9)
  B.dz('prasa', ALARM, 0.7)
  B.dz('uderzenie', ALARM + 0.24, 1)
  B.dz('szum', s2 + 0.5, 0.45)
  for (const x of szarp) B.dz('klik', x + 0.06, 0.5)
  B.dz('szum', T(2, 'drukarka') + 0.2, 0.4)
  obrys(B, T(2, 'zatrzymało') - 0.06, T(2, 'drukarka') - 0.06, ZACIETE)
  B.napis('ostrze na drodze etykiet', T(2, 'na') - 0.04, T(2, 'drukarka') - 0.05)

  // ═════ 3. Wyłącznik, kabel z gniazdka; ostrze jest ostre ═════
  const wyl = T(3, 'wyłącz') + 0.1
  const kab = T(3, 'kabel') + 0.06
  const ost3 = T(3, 'ostrze') - 0.12
  const ostre = T(3, 'ostre')
  const s4 = S(4)
  const gc: V3 = [GN[0] - 1.5, GN[1], GN[2] - 4]
  const k3: Kl[] = [
    { t: s3 - 0.1, az: -140, el: 14, d: 34, cel: [SW[0], SW[1] + 2, SW[2]], fov: 28 },
    { t: wyl - 0.05, az: -158, el: 7, d: 17, cel: [SW[0], SW[1], SW[2]], fov: 28 },
    { t: wyl + 0.3, az: -162, el: 7, d: 18, cel: [SW[0] - 0.4, SW[1] - 0.3, SW[2]], fov: 28 },
    { t: kab - 0.12, az: -186, el: 10, d: 40, cel: gc, fov: 28 },
    { t: ost3 + 0.1, az: -194, el: 9, d: 33, cel: gc, fov: 28 },
  ]
  const p3: Poza = (d, t) => {
    const wl = 1 - k(t, wyl - 0.03, wyl + 0.03, (x) => x)
    gil(d, ZACIETE)
    if (t > wyl) bezPradu(d)
    else {
      panel(d, ZLE)
      d.pokaz(ALERT)
    }
    d.wlacznik(wl)
    kabel(d, 7.5 * k(t, kab, kab + 0.42, Easing.bezier(0.6, 0, 0.25, 1)))
    const c = lot(t, k3)
    const x = k(t, wyl + 0.3, kab - 0.1)
    return { kadr: c, ust: jasno({ cien: 0.36 * (1 - x), klucz: [-18, 34, -46], cienR: lerp(12, 30, x), cienCel: [lerp(SW[0], GN[0], x), 8, lerp(SW[2], GN[2], x)] }) }
  }
  B.ujecie({ od: CIECIE3, poza: p3 })
  przetnij(B, CIECIE3, pBc, { x: 1560, y: 800, kat: 0 }, { obrot: -6, od: 0.25 })
  B.napis('wyłącznik z tyłu', wyl - 0.16, T(3, 'wyjmij') - 0.12)
  B.napis('kabel z gniazdka', kab - 0.06, ost3 - 0.16)
  B.dz('przelacznik', wyl, 1)
  B.dz('szum', kab - 0.3, 0.4)
  B.dz('wtyczka', kab + 0.1, 0.8)

  const kO: Kl[] = [
    { t: ost3 - 0.05, az: -44, el: 24, d: 36 * F, cel: [G.XS, 16.6, 22.4], fov: 28 },
    { t: ostre - 0.1, az: -16, el: 9, d: 37 * F, cel: [G.XS, 20, 22.4], fov: 28 },
    { t: s4 + 0.1, az: -6, el: 8, d: 36 * F, cel: [G.XS, 20.2, 22.4], fov: 28 },
  ]
  const s3w = haslo({ tx: 'OSTRE', ref: lot(ostre + 0.6, kO, { dryf: 0 }), szer: 0.62, gora: 13, gl: 4 })
  const pO = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, kO)
    tylkoPustka(d)
    gil(d, lerp(ZACIETE, 1, k(t, ost3, ostre))).szyba(0.14)
    s3w(d, c, oknoSlowa(t, ostre + 0.22, s4 - 0.12), TUSZ, { dy: -0.6 * (1 - k(t, ostre + 0.22, ostre + 0.48, OUT)) })
    return c
  }
  const pOj: Poza = (d, t) => { const c = pO(d, t); return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) } }
  const pOz: Poza = (d, t) => { const c = pO(d, t); return { kadr: c, ust: zalane(ZOLTE, { ...cien(c), podloga: false, cien: 0.3 }) } }
  B.ujecie({ od: ost3, poza: pOj })
  B.ujecie({ od: ostre - 0.02, krag: { p: [G.XS, 16.4, Z_NOZ], dl: 0.25 }, poza: pOz })
  przetnij(B, ost3, p3, { x: 960, y: 540, kat: 14 }, { obrot: 8, zLewej: true })
  B.napis('nie dotykaj palcami', T(3, 'nie') - 0.04, s4 - 0.12, { y: 912 })
  B.dz('wysun', ost3 + 0.4, 0.5)
  B.dz('uderzenie', ostre + 0.22, 0.9)

  // ═════ 4–5. Pokrywa, etykiety, śruba, osłona; klej z ostrza (jedno ujęcie) ═════
  const s5 = S(5)
  const s6 = S(6)
  const pok = T(4, 'pokrywę')
  const ety = T(4, 'etykiety')
  const gily = T(4, 'gilotyny')
  const odk = T(4, 'odkręć')
  const sru = T(4, 'śrubę')
  const zdj = T(4, 'zdejmij') + 0.05
  const alk = T(5, 'alkoholem')
  const zet = T(5, 'zetrzyj') - 0.12
  const ZK = T(5, 'ostrza') + 0.42
  const PRZEJ = Easing.bezier(0.4, 0.1, 0.6, 0.9)
  const xP = (t: number) => lerp(G.XL + 0.3, G.XP - 0.3, k(t, zet, ZK, PRZEJ))
  /** położenie ostrza, gdy osłona jest zdjęta */
  const NZ = 0.75
  const k4: Kl[] = [
    { t: s4 - 0.1, az: 46, el: 15, d: 110 * F, cel: [W / 2, 20, 0], fov: 28 },
    { t: pok + 0.1, az: 38, el: 16, d: 98 * F, cel: [1 + W / 2, 19.4, 3], fov: 28 },
    { t: ety - 0.05, az: 32, el: 22, d: 46 * F, cel: [XC, 17.4, 17], fov: 28 },
    { t: gily + 0.35, az: 24, el: 20, d: 36 * F, cel: [XC, 17.4, 20], fov: 28 },
    { t: odk + 0.12, az: 30, el: 13, d: 16, cel: [G.x1 - 2.6, 18.1, 23.6], fov: 28 },
    { t: sru + 0.4, az: 22, el: 13, d: 17, cel: [G.x1 - 2.8, 18.0, 23.6], fov: 28 },
    { t: zdj + 0.3, az: 10, el: 18, d: 30 * F, cel: [G.XS, 17.8, 22.6], fov: 28 },
    { t: s5 + 0.3, az: -6, el: 20, d: 24 * F, cel: [G.XS - 1, 17.2, 22.4], fov: 28 },
    { t: zet, az: -14, el: 18, d: 15, cel: [G.XL + 2.6, 17.0, 22.4], fov: 28 },
    { t: ZK - 0.1, az: 14, el: 18, d: 15, cel: [G.XP - 2.6, 17.0, 22.4], fov: 28 },
    { t: s6 - 0.1, az: 6, el: 16, d: 21 * F, cel: [G.XS + 0.5, 17.1, 22.4], fov: 28 },
  ]
  const p4: Poza = (d, t) => {
    const c = lot(t, k4)
    d.otworz(k(t, pok - 0.12, pok + 0.42, IO))
    otwarta(d, 0.8 * k(t, pok + 0.4, ety - 0.02, IO))
    const w = k(t, ety + 0.02, gily + 0.4, Easing.bezier(0.5, 0, 0.3, 1))
    przedNozem(d, lerp(W_ZAC, -S_TNIJ - 12, w))
    // śruba: kilka obrotów (wychodzi 0,8 cm), potem precz; osłona do przodu i do góry
    const sr = 0.8 * k(t, odk + 0.1, sru + 0.3, Easing.bezier(0.3, 0, 0.7, 1)) + 30 * k(t, sru + 0.3, sru + 0.62, IN)
    const o = k(t, zdj, zdj + 0.75, (v) => v)
    const noz = lerp(ZACIETE, NZ, k(t, zdj + 0.4, s5))
    const wl = gil(d, noz, o, sr)
    wl.szyba(1 - 0.82 * k(t, ety - 0.3, ety + 0.05) * (1 - k(t, gily + 0.4, odk - 0.15)))
    bezPradu(d)
    // patyczek nadlatuje, zawisa przy „alkoholem” i przejeżdża po ostrzu
    const x = xP(t)
    if (t > s5 + 0.05 && t < ZK + 0.45) {
      const pr = k(t, zet, zet + 0.1) * (1 - k(t, ZK - 0.1, ZK))
      const od = 9 * (1 - k(t, s5 + 0.05, alk, OUT)) + 1.5 * (1 - k(t, zet - 0.22, zet, IN)) + 12 * k(t, ZK + 0.02, ZK + 0.36, IN)
      patyk(d, x, noz, od, 0.08 * Math.sin(t * 36) * pr, 0.05 * Math.sin(t * 36) * pr)
    }
    // klej znika za patyczkiem, zostaje mokry ślad, który wysycha
    naloz(W, wl.klej, t < zet ? G.XL : x, G.XP, 1)
    naloz(W, wl.mokre, G.XL, t < zet ? G.XL : t < ZK ? x : G.XP, 0.3 * (1 - k(t, T(5, 'poczekaj'), s6 - 0.2)))
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: s4 - 0.02, poza: p4 })
  przetnij(B, s4 - 0.02, pOz, { x: 960, y: 640, kat: -9 }, { obrot: -7 })
  B.napis('etykiety z gilotyny', T(4, 'wyjmij') - 0.02, odk - 0.12)
  B.napis('odkręć śrubę', odk - 0.02, zdj - 0.12)
  B.napis('zdejmij osłonę', zdj - 0.04, s5 - 0.02, { y: 912 })
  // kropka siedzi na środku wacika także wtedy, gdy patyczek dopiero zbliża się do ostrza
  const odW = (t: number) => 1.5 * (1 - k(t, zet - 0.22, zet, IN))
  B.podpis('alkohol izopropylowy', (t) => {
    const x = xP(t)
    const o = 0.75 + odW(t)
    return [x + KIER.x * o, krawedz(W, x, NZ) + 0.3 + KIER.y * o, Z_NOZ + KIER.z * o]
  }, alk - 0.02, T(5, 'klej') - 0.16, 420, 270)
  B.napis('klej z ostrza', T(5, 'klej') - 0.06, T(5, 'poczekaj') - 0.06)
  B.napis('poczekaj, aż wyschnie', T(5, 'poczekaj') - 0.02, s6 - 0.12)
  B.dz('pokrywa', pok + 0.1, 0.8)
  B.dz('dzwignia', pok + 0.56, 0.6)
  B.dz('wysun', ety + 0.25, 0.7)
  B.dz('pokretlo', odk + 0.2, 0.8)
  B.dz('pokretlo', sru + 0.05, 0.7)
  B.dz('klik', sru + 0.32, 0.5)
  B.dz('wysun', zdj + 0.12, 0.7)
  B.dz('szum', zdj + 0.4, 0.4)
  B.dz('szum', s5 + 0.3, 0.3)
  for (const x of [0.1, 0.5, 0.9, 1.3]) if (zet + x < ZK - 0.1) B.dz('wysun', zet + x, 0.35)
  B.dz('powietrze', T(5, 'poczekaj') + 0.3, 0.35)

  // ═════ 6–7a. Olej: cienko, nadmiar precz; osłona i śruba wracają ═════
  const s7 = S(7)
  const OL0 = T(6, 'ostrze') - 0.05
  const OL1 = T(6, 'oleju') + 0.2
  const nad = T(6, 'nadmiar')
  const N0 = nad + 0.18
  const N1 = T(6, 'zetrzyj') + 0.42
  const osl = T(7, 'osłonę')
  const dok = T(7, 'dokręć')
  const sr7 = T(7, 'śrubę')
  const pod = T(7, 'podłącz')
  const xO = (t: number) => lerp(G.XP - 0.25, G.XL + 0.25, k(t, OL0, OL1, PRZEJ))
  const xN = (t: number) => lerp(G.XL + 0.25, G.XP - 0.25, k(t, N0, N1, PRZEJ))
  const k6: Kl[] = [
    { t: s6 - 0.1, az: 30, el: 16, d: 16, cel: [G.XP - 2.4, 17.0, 22.4], fov: 28 },
    { t: OL0, az: 26, el: 17, d: 15, cel: [G.XP - 2.6, 17.0, 22.4], fov: 28 },
    { t: OL1 - 0.05, az: -12, el: 19, d: 15, cel: [G.XL + 2.6, 17.0, 22.4], fov: 28 },
    { t: nad - 0.1, az: -4, el: 13, d: 13, cel: [G.XL + 3.4, 16.9, 22.4], fov: 28 },
    { t: N1, az: 14, el: 17, d: 17, cel: [G.XP - 3, 17.0, 22.4], fov: 28 },
    { t: osl - 0.1, az: 18, el: 18, d: 34 * F, cel: [G.XS, 17.8, 23], fov: 28 },
    { t: dok, az: 28, el: 13, d: 17, cel: [G.x1 - 2.6, 18.1, 23.6], fov: 28 },
    { t: pod, az: 34, el: 13, d: 16, cel: [G.x1 - 2.6, 18.1, 23.6], fov: 28 },
  ]
  const p6: Poza = (d, t) => {
    const c = lot(t, k6)
    d.otworz(1)
    otwarta(d, 0.8)
    przedNozem(d, -S_TNIJ - 12)
    const x = xO(t)
    const x2 = xN(t)
    const o = 1 - k(t, osl - 0.5, osl + 0.22, (v) => v)
    const sr = 30 * (1 - k(t, osl + 0.22, dok - 0.02, OUT)) + 0.8 * (1 - k(t, dok, sr7 + 0.36, Easing.bezier(0.3, 0, 0.7, 1)))
    const wl = gil(d, NZ, o, sr)
    bezPradu(d)
    // najpierw gruba warstwa, po drugim przejściu patyczka zostaje cienka
    const gr = 0.8
    const ci = 0.45
    const om = wl.mokre.material as THREE.MeshPhysicalMaterial
    if (t < N0) {
      naloz(W, wl.olej, x, G.XP, t < OL0 ? 0 : gr)
      om.color.set('#DCEFF7')
    } else {
      naloz(W, wl.olej, x2, G.XP, t < N1 ? gr : 0)
      naloz(W, wl.mokre, G.XL, x2, ci)
      om.color.set(OLEJ)
    }
    if (t >= N1) naloz(W, wl.mokre, G.XL, G.XP, ci)
    // nadmiar spływa w czubek litery V
    const kr = k(t, OL1 - 0.3, nad + 0.1) * (x2 > G.XS ? 0 : 1)
    wl.kropla.visible = kr > 0.02
    wl.kropla.scale.set(0.27 * kr, 0.32 * kr, 0.14 * kr)
    wl.kropla.position.set(G.XS, 0.02 - 0.16 * kr, 0.16)
    if (t < OL1 + 0.4) patyk(d, x, NZ, 8 * (1 - k(t, s6 + 0.04, OL0, OUT)) + 9 * k(t, OL1 + 0.02, OL1 + 0.36, IN))
    else if (t > nad - 0.2 && t < N1 + 0.4) patyk(d, x2, NZ, 9 * (1 - k(t, nad - 0.2, N0, OUT)) + 12 * k(t, N1 + 0.02, N1 + 0.36, IN), 0.06 * Math.sin(t * 36) * k(t, N0, N0 + 0.1))
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: s6, poza: p6 })
  przetnij(B, s6, p4, { x: 960, y: 420, kat: 7 }, { obrot: 6, zLewej: true })
  B.napis('olej silikonowy', T(6, 'cienką') - 0.06, nad - 0.1)
  B.napis('nadmiar zetrzyj', nad - 0.04, s7 - 0.06)
  B.napis('osłona na miejsce', osl - 0.1, dok - 0.1, { y: 912 })
  B.napis('dokręć śrubę', dok - 0.02, pod - 0.24)
  B.dz('szum', s6 + 0.35, 0.3)
  for (const x of [0.05, 0.45, 0.85]) B.dz('wysun', OL0 + x, 0.3)
  B.dz('wysun', N0 + 0.1, 0.35)
  B.dz('wysun', N0 + 0.5, 0.35)
  B.dz('uderzenie', osl + 0.22, 0.9)
  B.dz('pokretlo', dok + 0.1, 0.8)
  B.dz('pokretlo', sr7 + 0.06, 0.7)
  B.dz('klik', sr7 + 0.37, 0.8)

  // ═════ 7b. Kabel do gniazdka, wyłącznik ═════
  const c7 = pod - 0.1
  const KAB = T(7, 'kabel') + 0.14
  const WLA = T(7, 'włącz') + 0.28
  const ost7 = T(7, 'ostrze')
  const c8 = ost7 - 0.1
  const k7: Kl[] = [
    { t: c7 - 0.05, az: -198, el: 12, d: 42, cel: gc, fov: 28 },
    { t: KAB + 0.04, az: -188, el: 9, d: 31, cel: gc, fov: 28 },
    { t: WLA - 0.12, az: -160, el: 7, d: 18, cel: [SW[0], SW[1], SW[2]], fov: 28 },
    { t: c8 + 0.2, az: -150, el: 8, d: 20, cel: [SW[0], SW[1] + 0.6, SW[2]], fov: 28 },
  ]
  const p7: Poza = (d, t) => {
    gil(d, ZACIETE)
    bezPradu(d)
    if (t > WLA) {
      panel(d, poWlaczeniu(t - WLA))
      ekranPoWlaczeniu(d, t - WLA)
    }
    d.wlacznik(k(t, WLA - 0.03, WLA + 0.03, (x) => x))
    kabel(d, 7.5 * (1 - k(t, c7, KAB, IN)))
    const c = lot(t, k7)
    const x = k(t, KAB, WLA - 0.1)
    return { kadr: c, ust: jasno({ cien: 0.36 * x, klucz: [-18, 34, -46], cienR: lerp(30, 12, x), cienCel: [lerp(GN[0], SW[0], x), 8, lerp(GN[2], SW[2], x)] }) }
  }
  B.ujecie({ od: c7, poza: p7 })
  przetnij(B, c7, p6, { x: 960, y: 600, kat: -12 }, { obrot: -8 })
  B.napis('podłącz kabel', pod - 0.02, KAB + 0.16)
  B.napis('włącz', T(7, 'włącz') - 0.04, c8 - 0.14)
  B.dz('wtyczka', KAB, 0.9)
  B.dz('przelacznik', WLA, 1)
  B.dz('prad', WLA + 0.12, 0.35)

  // ═════ 7c–8. Ostrze wraca samo, zielono, gilotyna znowu tnie; czyść po każdej rolce ═════
  const s8 = S(8)
  const s9 = S(9)
  const WR = T(7, 'wróci') + 0.06
  const got = T(8, 'gotowe')
  const ZI = got - 0.2
  const OD = got - 0.2 // od kiedy kadr jest szeroki, a kolor już pełny
  const czy = T(8, 'czyść')
  const rol = T(8, 'rolce')
  const C8: number[] = []
  for (let c = Math.ceil((OD + 0.3) * 2) / 2; c < s9 + 0.1; c += 0.5) C8.push(c)
  const AL2 = T(9, 'wraca') - 0.06
  const gil9 = T(9, 'gilotyna')
  const zgl = T(9, 'zgłoś')
  const KON = zgl - 0.1
  const k8: Kl[] = [
    { t: c8 - 0.05, az: -26, el: 28, d: 24 * F, cel: [XC, 17.4, 22.6], fov: 30 },
    { t: WR + 0.4, az: 4, el: 22, d: 19 * F, cel: [XC, 17.2, 22.6], fov: 30 },
    { t: s8 - 0.15, az: 8, el: 21, d: 20 * F, cel: [XC, 17.2, 22.6], fov: 30 },
    { t: s8 + 0.45, az: -10, el: 5, d: 30, cel: [EKR.x + 0.5, EKR.y - 1.6, EKR_Z], fov: 27 },
    { t: ZI - 0.02, az: -3, el: 4, d: 27, cel: [EKR.x + 0.5, EKR.y - 1.6, EKR_Z], fov: 27 },
    { t: OD + 0.22, az: 10, el: 5, d: 116 * F, cel: [W / 2, 23, 1], fov: 28 },
    { t: czy, az: 5, el: 5, d: 113 * F, cel: [W / 2, 23, 1], fov: 28 },
    { t: rol + 0.1, az: 14, el: 8, d: 150 * F, cel: [24 + W, 19, 2], fov: 28 },
    { t: s9 - 0.1, az: 18, el: 8, d: 148 * F, cel: [25 + W, 19, 2], fov: 28 },
    { t: AL2 + 0.1, az: -2, el: 5, d: 62 * F, cel: [-2 + W / 2, 19, 14], fov: 28 },
    { t: gil9 - 0.1, az: -8, el: 6, d: 44 * F, cel: [XC - 2, 18, 20], fov: 28 },
    { t: gil9 + 0.5, az: 22, el: 20, d: 34 * F, cel: [XC, 17.5, 21], fov: 28 },
    { t: zgl, az: 30, el: 19, d: 30 * F, cel: [XC, 17.4, 21], fov: 28 },
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(OD + 0.45, k8, { dryf: 0 }), szer: 0.74 })
  const szarp9 = [AL2 + 0.5, gil9 + 0.4, gil9 + 0.95]
  const p8 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k8)
    const zle = t >= AL2
    let noz: number
    if (t < OD - 0.1) {
      przedNozem(d, -0.25)
      noz = ZACIETE * (1 - k(t, WR - 0.12, WR + 0.22, IO)) + 0.03 * drga(t, WR + 0.22, 12, 12)
    } else if (!zle) {
      noz = praca(d, t, C8, OD)
      // ostatnia etykieta przed błędem zostaje pod nożem
      if (t > s9 + 0.1) {
        przedNozem(d, W_ZAC * k(t, s9 + 0.1, AL2 - 0.1))
        noz = Math.max(ostrze(t, C8), ZACIETE * k(t, AL2 - 0.17, AL2 - 0.1, IN))
      }
    } else noz = zaciete(d, t, AL2, szarp9)
    const wl = gil(d, noz)
    wl.szyba(Math.min(1, 0.16 + 0.84 * k(t, s8 - 0.1, s8 + 0.3), 1 - 0.84 * k(t, gil9 - 0.1, gil9 + 0.35)))
    if (zle) {
      panel(d, ZLE)
      d.pokaz(ALERT)
    } else {
      panel(d, poWlaczeniu(t - WLA))
      ekranPoWlaczeniu(d, t - WLA)
    }
    // nowa rolka etykiet wtacza się z prawej i staje obok drukarki
    if (t > czy - 0.4 && t < s9 + 0.45) {
      const g = wl.rolka
      const X = 30 + W
      const dr = 80 * (1 - k(t, czy - 0.4, rol + 0.1, OUT)) + 120 * k(t, s9 - 0.15, s9 + 0.35, IN)
      g.visible = true
      g.position.set(X + dr, 10.1, 4)
      g.children[0].rotation.x = dr / 10.1
    }
    s8w(d, c, oknoSlowa(t, OD + 0.22, czy - 0.1), '#FFFFFF', { dy: -0.9 * (1 - k(t, OD + 0.22, OD + 0.48, OUT)) })
    return c
  }
  const p8j: Poza = (d, t) => { const c = p8(d, t); return { kadr: c, ust: jasno(cien(c)) } }
  const p8z: Poza = (d, t) => { const c = p8(d, t); const r = t > czy - 0.4 && t < s9 + 0.3; return { kadr: c, ust: zalane(ZIEL, { ...cien(c), cienR: r ? 70 : cien(c).cienR, cienCel: r ? [20 + W / 2, 8, 0] : cien(c).cienCel }) } }
  const p8c: Poza = (d, t) => { const c = p8(d, t); return { kadr: c, ust: czerwono(cien(c)) } }
  B.ujecie({ od: c8, poza: p8j })
  B.ujecie({ od: ZI, krag: { p: LED(0), dl: 0.25 }, poza: p8z })
  B.ujecie({ od: AL2, krag: { p: H.EKR, dl: 0.34 }, poza: p8c })
  przetnij(B, c8, p7, { x: 960, y: 520, kat: 10 }, { obrot: 7, zLewej: true })
  const P9 = (): [number, number] => [1330, 830]
  polciecia(B, AL2, AL2 + 0.35, KON, p8c, P9, TLO)
  B.napis('ostrze samo wraca', ost7 + 0.1, s8 - 0.1)
  B.napis('po każdej rolce', czy + 0.1, s9 - 0.16)
  B.napis('gilotyna do naprawy', gil9 - 0.04, KON - 0.14, { y: 912 })
  B.dz('wysun', WR - 0.05, 0.6)
  B.dz('klik', WR + 0.2, 0.9)
  B.dz('szum', s8 + 0.15, 0.4)
  B.dz('lampka', ZI + 0.02, 1)
  B.dz('uderzenie', OD + 0.24, 0.95)
  B.dz('druk', OD, 0.3, { dl: czy - OD })
  C8.forEach((c) => c < s9 && B.dz('ciecie', c, c < czy ? 0.5 : 0.22))
  B.dz('uderzenie', rol + 0.1, 0.5)
  B.dz('klik', AL2, 0.9)
  B.dz('prasa', AL2, 0.7)
  B.dz('uderzenie', AL2 + 0.3, 0.7)
  for (const x of szarp9) B.dz('klik', x + 0.06, 0.45)
  B.dz('szum', gil9 + 0.2, 0.4)

  // ═════ 9. Zgłoszenie: kadr zostaje docięty do końca ═════
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, {
    ...q,
    p: H.EKR,
    reszta: (d, t) => {
      gil(d, 0)
      // etykieta z adresem przechodzi przez gilotynę prosto
      const p = bieg(t, q.ad - 0.1, q.ad + 0.95, 13.5)
      d.etykiety({ posuw: p, wystaje: -0.15 + Math.min(p, 13.4), druk: 'adres', ugiecie: 0.14 })
    },
  })
  const kon = B.U[B.U.length - 1]
  kon.krag = undefined
  kon.od = KON
  przetnij(B, KON, p8c, { x: 1330, y: 830, kat: 0 }, { obrot: -6, od: 0.35 })
  return q
}

export const Zt411CutterError = utworzFilm('ZT411', gilotyna)
export const Zt421CutterError = utworzFilm('ZT421', gilotyna)
