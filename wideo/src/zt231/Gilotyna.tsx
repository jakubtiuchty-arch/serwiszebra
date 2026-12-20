import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import type { StanEkranu } from './ekrany'
import { CZERW, czerwono, jasno, lot, type Kl } from './Film'
import { ZL } from './dodatki'
import { ET_X, SKOK, tor, type Drukarka } from './model'
import { ZIEL, ZOLTE, cien, ekranPoWlaczeniu, haslo, odlec, oknoSlowa, otwarta, panel, poWlaczeniu, scenaKoncowa, tylkoPustka, utworzFilm, zalane, type Budowa, type Koniec, type St } from './Zestaw'
import type { Poza } from './Zasoby'

// „Cutter Error” (ZT231) i sam czerwony STATUS (ZT111): ostrze gilotyny stanęło na drodze etykiet.
// Motyw: cięcie. Każde przejście to jedno proste cięcie kadru: dolna część starej sceny spada, pod nią jest już nowa.
// Gdy ostrze się zacina, kadr też zostaje przecięty tylko do połowy i wisi, aż drukarka zostanie wyłączona.

const ALERT: StanEkranu = { e: 'alert', tyt: 'Cutter Error', l: ['A cutter error occurred.', 'Restart the printer.'], kol: 'r' }
/** wysokość zablokowanego ostrza: boki etykiety przecięte, środek jeszcze trzyma */
const ZACIETE = 0.7
/** środek ostrza i miejsce cięcia na torze etykiet */
const OSTRZE: V3 = [2.6, 12.5, 19.5]
const S_TNIJ = (() => {
  let s = 0
  while (tor(s)[0] < 19.45) s += 0.01
  return s
})()

// ───────────────────────── własne części: warstwa na ostrzu, przezroczysta osłona, rolki ─────────────────────────

const XL = -3.95
const XP = 9.15
const XS = 2.6
/** krawędź tnąca w układzie ostrza */
const krawedz = (x: number) => 10.75 + (1.05 * Math.abs(x - XS)) / 6.55
const N_WAR = 120
const N_PRZ = 14
const OLEJ = '#F3E9CF'

type Wlasne = { olej: THREE.Mesh; mokre: THREE.Mesh; kropla: THREE.Mesh; rolki: THREE.Group[]; szyba: (kryc: number) => void }
const WL = new WeakMap<Drukarka, Wlasne>()
export const wlasne = (d: Drukarka): Wlasne => {
  const jest = WL.get(d)
  if (jest) return jest
  const warstwa = (kolor: string, z: number) => {
    const g = new THREE.BufferGeometry()
    const P: number[] = []
    const K: number[] = []
    const I: number[] = []
    for (let i = 0; i <= N_WAR; i++) {
      const x = lerp(XL, XP, i / N_WAR)
      // lekko wypukły przekrój i biała smuga: ciecz widać po błysku, nie po kolorze
      for (let j = 0; j <= N_PRZ; j++) {
        const q = j / N_PRZ
        const bl = Math.exp(-(((q - 0.3) / 0.08) ** 2))
        const br = 0.5 * k(q, 0.8, 0.97) * (1 - k(q, 0.97, 1))
        P.push(x, krawedz(x) - 0.62 * q, z + 0.07 * Math.sin(Math.PI * q))
        K.push(1 - 0.35 * br, 1 - 0.4 * br, 1 - 0.5 * br, clamp01(0.24 + 0.76 * bl + br))
      }
      if (i < N_WAR)
        for (let j = 0; j < N_PRZ; j++) {
          const a = i * (N_PRZ + 1) + j
          const b = a + N_PRZ + 1
          I.push(a, a + 1, b, a + 1, b + 1, b)
        }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(K, 4))
    g.setIndex(I)
    g.computeVertexNormals()
    const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: kolor, vertexColors: true, transparent: true, opacity: 0, roughness: 0.04, clearcoat: 1, depthWrite: false }))
    m.renderOrder = 3
    m.visible = false
    d.op.noz.add(m)
    return m
  }
  const olej = warstwa(OLEJ, 19.5)
  const mokre = warstwa('#DCEFF7', 19.505)
  const kropla = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), new THREE.MeshPhysicalMaterial({ color: OLEJ, roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.45 }))
  kropla.visible = false
  d.op.noz.add(kropla)
  const rolki = [0, 1, 2].map(() => {
    const g = new THREE.Group()
    const r = d.rolka.clone(true)
    r.position.set(0, 0, 0)
    r.rotation.set(0, 0, 0)
    r.scale.setScalar(1)
    const box = new THREE.Box3().setFromObject(r)
    r.position.x = -(box.min.x + box.max.x) / 2
    const os = new THREE.Group() // toczy się wokół własnej osi
    os.add(r)
    g.add(os)
    g.rotation.y = -Math.PI / 2 // czołem do widza
    g.visible = false
    d.g.add(g)
    return g
  })
  // osłona i śruba: te same bryły z przezroczystymi kopiami materiałów
  const siatki: { m: THREE.Mesh; a: THREE.Material; b: THREE.Material }[] = []
  for (const g of [d.op.oslona, d.op.sruba])
    g.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const b = (m.material as THREE.Material).clone()
      b.transparent = true
      b.depthWrite = false
      siatki.push({ m, a: m.material as THREE.Material, b })
    })
  const szyba = (kryc: number) =>
    siatki.forEach((s) => {
      s.m.material = kryc < 0.995 ? s.b : s.a
      s.b.opacity = kryc
      s.m.castShadow = kryc > 0.6
      s.m.visible = kryc > 0.01
    })
  // płyta za ostrzem odrobinę ciemniejsza niż ostrze, inaczej stal zlewa się ze stalą
  const plyta = d.op.gilotyna.children[0] as THREE.Mesh
  const ciemna = (plyta.material as THREE.MeshStandardMaterial).clone()
  ciemna.color.multiplyScalar(0.42)
  plyta.material = ciemna
  const klinga = d.op.noz.children[0] as THREE.Mesh
  klinga.material = new THREE.MeshPhysicalMaterial({ color: '#C6CED3', metalness: 0.45, roughness: 0.28, clearcoat: 0.5 })
  const w: Wlasne = { olej, mokre, kropla, rolki, szyba }
  d.poZeruj.push(() => {
    for (const m of [olej, mokre, kropla, ...rolki]) m.visible = false
    szyba(1)
  })
  WL.set(d, w)
  return w
}
/** warstwa na ostrzu na odcinku od xa do xb */
const naloz = (m: THREE.Mesh, xa: number, xb: number, kryc: number) => {
  const i = (x: number) => Math.round(clamp01((x - XL) / (XP - XL)) * N_WAR)
  const [a, b] = [i(xa), i(xb)]
  m.visible = b > a && kryc > 0.005
  m.geometry.setDrawRange(a * 6 * N_PRZ, (b - a) * 6 * N_PRZ)
  ;(m.material as THREE.MeshPhysicalMaterial).opacity = kryc
}
/** patyczek dotyka ostrza w miejscu x; od = odległość od ostrza w cm, trzonek w stronę widza i w górę */
const patyk = (d: Drukarka, x: number, noz: number, od: number, dy = 0, obrot = 0.6) => {
  d.patyczek.visible = true
  d.patyczek.position.set(x, krawedz(x) - 0.3 + 1.75 * noz + dy + 0.5 * od, 19.82 + od)
  d.patyczek.rotation.set(-2.3, 0, obrot)
}

// ───────────────────────── etykiety: wysuw, cięcie, odcięty kawałek ─────────────────────────

/** ostrze przy cięciach w chwilach C (0..1) */
const ostrze = (t: number, C: number[]) => C.reduce((m, c) => Math.max(m, k(t, c - 0.07, c, IN) * (1 - k(t, c + 0.1, c + 0.22))), 0)
/** długość wysunięcia za linią cięcia w chwili t; po każdym cięciu od nowa, ostatnia etykieta może mieć inną długość */
const wysuw = (t: number, C: number[], a: number, dl = SKOK) => {
  let p = a
  for (const c of C) {
    if (t < c) return dl * k(t, p, c - 0.07, Easing.bezier(0.3, 0, 0.5, 1))
    p = c + 0.16
  }
  return 0
}
/** odcięty kawałek etykiety: zjeżdża po obudowie gilotyny i spada na blat */
const kawalek = (d: Drukarka, i: number, dt: number, dl = SKOK, bok = 0) => {
  const g = d.tasmy[i]
  g.g.visible = dt >= 0
  if (dt < 0) return
  const sm = S_TNIJ + dl / 2
  const [zc, yc] = tor(sm)
  const LAD = 0.26 // po tylu sekundach leży na blacie
  const u = Math.min(dt, LAD)
  const y = dt < LAD ? lerp(yc, 0.12 + 0.03 * i, (u / LAD) ** 2) : 0.12 + 0.03 * i
  const z = zc + 34 * u + 4 * (1 - Math.exp(-Math.max(0, dt - LAD) * 14))
  const pl = k(dt, 0.04, LAD)
  const a = -0.62 * Math.sin(Math.PI * clamp01(u / LAD))
  g.g.position.x = bok * u * 18
  g.ustaw(S_TNIJ, S_TNIJ + dl, (s) => {
    const [z1, y1] = tor(s)
    const [rz, ry] = [lerp(z1 - zc, s - sm, pl), lerp(y1 - yc, 0, pl)]
    return [z + rz * Math.cos(a) - ry * Math.sin(a), y + rz * Math.sin(a) + ry * Math.cos(a)]
  }, ET_X, S_TNIJ + dl, 'druk')
}
/** praca gilotyny: etykiety wychodzą, w chwilach C są odcinane i spadają; zwraca położenie ostrza */
const praca = (d: Drukarka, t: number, C: number[], a: number) => {
  const w = wysuw(t, C, a)
  d.etykiety({ posuw: S_TNIJ + w + 2 * SKOK, wystaje: S_TNIJ + w, druk: 'druk' })
  const byly = C.filter((c) => c <= t)
  byly.slice(-3).forEach((c, j) => {
    const nr = byly.length - Math.min(3, byly.length) + j
    kawalek(d, nr % 3, t - c, SKOK, ((nr * 7) % 5) / 5 - 0.4)
  })
  return ostrze(t, C)
}
/** etykieta zatrzymana na ostrzu: napęd próbuje ją przesunąć i odpuszcza */
const zaciete = (d: Drukarka, t: number, od: number, szarp: number[] = []) => {
  const p = szarp.reduce((s, x) => s + 0.3 * k(t, x, x + 0.1) * (1 - k(t, x + 0.12, x + 0.3)), 0)
  const w = 4.6 + p + 0.05 * drga(t, od, 14, 9)
  d.etykiety({ posuw: w + S_TNIJ + 2 * SKOK, wystaje: S_TNIJ + w, druk: 'druk' })
  return ZACIETE + 0.05 * drga(t, od, 13, 8) + szarp.reduce((s, x) => s + 0.05 * drga(t, x, 15, 12), 0)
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
const obrys = (B: Budowa, a: number, b: number, noz: number) =>
  B.N.push({
    od: a,
    doo: b,
    el: (t, c) => {
      const P = [XL, XS, XP].map((x) => naEkran(c, [x, krawedz(x) + 1.75 * noz, 19.48]))
      const d = `M${P.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`
      const u = k(t, a, a + 0.4, IO)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, b - 0.14, b) }}>
          {[['#FFFFFF', 18], [CZERW, 9]].map(([kol, g]) => (
            <path key={kol} d={d} pathLength={1} fill="none" stroke={kol as string} strokeWidth={g} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${u} 1.2`} opacity={u > 0 ? 1 : 0} />
          ))}
        </svg>
      )
    },
  })

/** sama gilotyna w pustej przestrzeni */
const modul = (d: Drukarka) => tylkoPustka(d)
/** mechanizm bez obudowy, ze ścianką */
const bezObudowy = (d: Drukarka) => {
  d.obudowa(false)
  d.czesci.sciana.visible = true
}
const bezPradu = (d: Drukarka) => {
  panel(d, [null, null, null, null, null])
  d.pokaz(null, 0)
}

// kabel i gniazdko za drukarką
const GN: V3 = [-43, 13, -36]
const GN_K = (-158 * Math.PI) / 180
const kabel = (d: Drukarka, wys: number) => {
  const v = [Math.sin(GN_K), Math.cos(GN_K)]
  d.dod.sciana(GN, GN_K)
  d.dod.zasilanie(0, { poz: [GN[0] + v[0] * (wys - 1.45), GN[1] - 0.02 * wys * wys, GN[2] + v[1] * (wys - 1.45)], obrY: GN_K, obrX: -0.02 * wys }, [[-13, 0.6, -40], [-26, 0.5, -55], [-41, 1.6, -58 - 0.4 * wys]])
}
const W = ZL.wlacznik

const gilotyna = (B: Budowa): Koniec => {
  const { T, H } = B
  const z = H.z111
  const S = (n: number) => B.S(n)
  const { LED } = H
  const ZLE: St[] = ['r', null, null, null, null]
  const OK: St[] = ['g', null, null, null, null]
  const PP: V3 = z ? LED(0) : H.EKR

  // ═════ 1. Ostrze tnie w rytm, trzecie cięcie rozcina też kadr; potem staje w połowie ═════
  const C1 = [0.5, 1.0, 1.5]
  const C2 = z ? [2.5] : [2.5, 3.0]
  const ZAM = 2.0
  const ALARM = z ? 3.0 : T(1, 'cutter') - 0.36
  const kA: Kl[] = [
    { t: 0, az: 56, el: 26, d: 26, cel: [2.6, 12, 20], fov: 30 },
    { t: 0.5, az: 44, el: 18, d: 20, cel: [2.6, 12.2, 19.8], fov: 30 },
    { t: 1.0, az: 32, el: 15, d: 19, cel: [2.7, 12.3, 19.8], fov: 30 },
    { t: 1.6, az: 24, el: 14, d: 21, cel: [2.9, 12.2, 19.8], fov: 30 },
  ]
  const pA: Poza = (d, t) => {
    bezObudowy(d)
    const noz = praca(d, t, C1, -0.02)
    wlasne(d)
    panel(d, [null, null, null, null, null])
    d.op.pokazGilotyne({ noz, oslonaCm: 99, srubaCm: 99 })
    const c = lot(t, kA)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  const s2 = S(2)
  const s3 = S(3)
  const ost2 = T(2, 'ostrze')
  const CIECIE3 = s3 - 0.02
  const MAK = { az: 16, el: 13, d: 18, cel: [2.6, 12.5, 19.8] as V3, fov: 30 }
  const kB: Kl[] = [
    { t: 1.45, az: 40, el: 17, d: 46, cel: [1.6, 13, 12], fov: 28 },
    { t: ZAM, az: 20, el: 8, d: 88, cel: [0, 19, 2], fov: 28 },
    { t: ALARM, az: 1, el: 5, d: 108, cel: [0, 23.4, 0], fov: 28 },
    { t: s2 + 0.1, az: -6, el: 5, d: 104, cel: [0, 23.4, 0], fov: 28 },
    ...(z
      ? ([
          { t: T(2, 'tylko'), az: -20, el: 7, d: 12.5, cel: [-8.9, 25.3, 20.5], fov: 27 },
          { t: T(2, 'status') + 0.2, az: 4, el: 4, d: 10.8, cel: [-8.9, 25.3, 20.5], fov: 27 },
          { t: ost2 - 0.2, az: 8, el: 5, d: 10.4, cel: [-9.0, 25.2, 20.5], fov: 27 },
          { t: ost2 + 0.4, ...MAK, az: 30, d: 22 },
          { t: s3, ...MAK, az: 12, d: 18 },
        ] as Kl[])
      : ([
          { t: T(2, 'zatrzymało') + 0.1, ...MAK, az: 34, d: 22 },
          { t: T(2, 'drukarka') - 0.1, ...MAK, az: 16, d: 18 },
          { t: T(2, 'czeka') + 0.1, az: -8, el: 4, d: 28, cel: [-7.2, 18.8, 21], fov: 27 },
          { t: s3, az: 3, el: 4, d: 24, cel: [-7.4, 18.7, 21], fov: 27 },
        ] as Kl[])),
  ]
  const ref1 = lot(ALARM + 0.45, kB, { dryf: 0 })
  const s1 = haslo({ tx: z ? 'GILOTYNA' : 'CUTTER ERROR', ref: ref1, szer: 0.8 })
  const WYJ = s2 + 0.22
  // kiedy osłona robi się przezroczysta, żeby było widać ostrze
  const [ms0, ms1] = z ? [ost2 - 0.1, s3 + 9] : [ost2 - 0.05, T(2, 'drukarka')]
  const szarp = z ? [ost2 + 0.55, T(2, 'na'), T(2, 'etykiet')] : [T(2, 'zatrzymało') + 0.06, T(2, 'na'), T(2, 'etykiet') + 0.1]
  const pB = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, kB)
    odlec(d, 1 - k(t, 1.4, ZAM + 0.03, (v) => v))
    if (t < 1.42) d.czesci.sciana.visible = true
    const os = 16 * (1 - k(t, 1.5, ZAM, IN))
    const noz = t < ALARM - 0.1 ? praca(d, t, C2, ZAM - 0.1) : zaciete(d, t, ALARM, szarp)
    d.op.pokazGilotyne({ noz: t < ALARM - 0.1 ? Math.max(noz, ZACIETE * k(t, ALARM - 0.17, ALARM - 0.1, IN)) : noz, oslonaCm: os, srubaCm: os })
    wlasne(d).szyba(1 - 0.84 * k(t, ms0, ms0 + 0.35) * (1 - k(t, ms1, ms1 + 0.3)))
    panel(d, t < ALARM ? OK : ZLE)
    d.pokaz(t < ALARM ? { e: 'home', stan: 'idle' } : ALERT)
    s1(d, c, oknoSlowa(t, ALARM + 0.24, WYJ), '#FFFFFF', { dy: -0.9 * (1 - k(t, ALARM + 0.24, ALARM + 0.5, OUT)) })
    return c
  }
  const pBj: Poza = (d, t) => { const c = pB(d, t); return { kadr: c, ust: jasno(cien(c)) } }
  const pBc: Poza = (d, t) => { const c = pB(d, t); return { kadr: c, ust: czerwono(cien(c)) } }
  B.ujecie({ od: 0, poza: pA })
  B.ujecie({ od: 1.5, poza: pBj })
  B.ujecie({ od: ALARM, krag: { p: PP, dl: 0.25 }, poza: pBc })
  przetnij(B, 1.5, pA, { y: 560, kat: -5 }, { obrot: 6 })
  // pęknięcie kadru leży na wysokości ostrza i kończy się przy brzegu etykiety; przy zbliżeniu odsuwa się na bok
  const P1 = (t: number): [number, number] => {
    const [px, py] = naEkran(lot(Math.min(t, WYJ), kB), [7.2, 12.2, 20])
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
  if (z) {
    B.podpis('tylko STATUS', LED(0), T(2, 'tylko') + 0.05, ost2 - 0.3, 330, -250)
    B.dz('lampka', T(2, 'tylko'), 0.9)
    B.dz('szum', ost2 + 0.1, 0.45)
  } else B.dz('szum', T(2, 'drukarka') + 0.2, 0.4)
  obrys(B, z ? ost2 + 0.3 : T(2, 'zatrzymało') - 0.06, z ? s3 - 0.16 : T(2, 'drukarka') - 0.06, ZACIETE)
  B.napis('ostrze na drodze etykiet', T(2, 'na') - 0.04, z ? s3 - 0.2 : T(2, 'drukarka') - 0.05)

  // ═════ 3. Wyłącznik, kabel z gniazdka; ostrze jest ostre ═════
  const wyl = T(3, 'wyłącz') + 0.1
  const kab = T(3, 'kabel') + 0.06
  const ost3 = T(3, 'ostrze') - 0.12
  const ostre = T(3, 'ostre')
  const s4 = S(4)
  const gc: V3 = [GN[0] - 1.5, GN[1], GN[2] - 4]
  const k3: Kl[] = [
    { t: s3 - 0.1, az: -140, el: 14, d: 34, cel: [W[0], W[1] + 2, W[2]], fov: 28 },
    { t: wyl - 0.05, az: -158, el: 7, d: 17, cel: [W[0], W[1], W[2]], fov: 28 },
    { t: wyl + 0.3, az: -162, el: 7, d: 18, cel: [W[0] - 0.4, W[1] - 0.3, W[2]], fov: 28 },
    { t: kab - 0.12, az: -186, el: 10, d: 40, cel: gc, fov: 28 },
    { t: ost3 + 0.1, az: -194, el: 9, d: 33, cel: gc, fov: 28 },
  ]
  const p3: Poza = (d, t) => {
    const wl = 1 - k(t, wyl - 0.03, wyl + 0.03, (x) => x)
    d.op.pokazGilotyne({ noz: ZACIETE })
    if (t > wyl) bezPradu(d)
    else panel(d, ZLE)
    d.dod.wlacznik(wl)
    kabel(d, 7.5 * k(t, kab, kab + 0.42, Easing.bezier(0.6, 0, 0.25, 1)))
    const c = lot(t, k3)
    const x = k(t, wyl + 0.3, kab - 0.1)
    return { kadr: c, ust: jasno({ cien: 0.36 * (1 - x), klucz: [-18, 34, -46], cienR: lerp(12, 30, x), cienCel: [lerp(W[0], GN[0], x), 8, lerp(W[2], GN[2], x)] }) }
  }
  B.ujecie({ od: CIECIE3, poza: p3 })
  przetnij(B, CIECIE3, pBc, { x: 1560, y: 800, kat: 0 }, { obrot: -6, od: 0.25 })
  B.napis('wyłącznik z tyłu', wyl - 0.16, kab - 0.35)
  B.napis('kabel z gniazdka', kab - 0.06, ost3 - 0.16)
  B.dz('przelacznik', wyl, 1)
  B.dz('szum', kab - 0.3, 0.4)
  B.dz('wtyczka', kab + 0.1, 0.8)

  const kO: Kl[] = [
    { t: ost3 - 0.05, az: -44, el: 24, d: 36, cel: [2.6, 10.8, 20], fov: 28 },
    { t: ostre - 0.1, az: -16, el: 17, d: 37, cel: [2.6, 13.4, 20], fov: 28 },
    { t: s4 + 0.1, az: -6, el: 15, d: 36, cel: [2.6, 13.4, 20], fov: 28 },
  ]
  const s3w = haslo({ tx: 'OSTRE', ref: lot(ostre + 0.6, kO, { dryf: 0 }), szer: 0.62, gora: 7, gl: 4 })
  const pO = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, kO)
    modul(d)
    d.op.pokazGilotyne({ noz: lerp(ZACIETE, 1, k(t, ost3, ostre)) })
    wlasne(d).szyba(0.14)
    s3w(d, c, oknoSlowa(t, ostre + 0.22, s4 - 0.12), TUSZ, { dy: -0.6 * (1 - k(t, ostre + 0.22, ostre + 0.48, OUT)) })
    return c
  }
  const pOj: Poza = (d, t) => { const c = pO(d, t); return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) } }
  const pOz: Poza = (d, t) => { const c = pO(d, t); return { kadr: c, ust: zalane(ZOLTE, { ...cien(c), podloga: false, cien: 0.3 }) } }
  B.ujecie({ od: ost3, poza: pOj })
  B.ujecie({ od: ostre - 0.02, krag: { p: OSTRZE, dl: 0.25 }, poza: pOz })
  przetnij(B, ost3, p3, { x: 960, y: 540, kat: 14 }, { obrot: 8, zLewej: true })
  B.napis('nie dotykaj palcami', T(3, 'nie') - 0.04, s4 - 0.12, { y: 912 })
  B.dz('wysun', ost3 + 0.4, 0.5)
  B.dz('uderzenie', ostre + 0.22, 0.9)

  // ═════ 4–5. Pokrywa, etykiety, śruba, osłona; klej z obu ostrzy (jedno ujęcie) ═════
  const s5 = S(5)
  const s6 = S(6)
  const pok = T(4, 'pokrywę')
  const ety = T(4, 'etykiety')
  const gil = T(4, 'gilotyny')
  const odk = T(4, 'odkręć')
  const sru = T(4, 'śrubę')
  const wys = T(4, 'wysuń') + 0.12
  const gor = T(4, 'góry') + 0.2
  const alk = T(5, 'alkoholem')
  const zet = T(5, 'zetrzyj') - 0.12
  const ZK = T(5, 'ostrzy') + 0.42
  const PRZEJ = Easing.bezier(0.4, 0.1, 0.6, 0.9)
  const xP = (t: number) => lerp(XL + 0.3, XP - 0.3, k(t, zet, ZK, PRZEJ))
  const k4: Kl[] = [
    { t: s4 - 0.1, az: 46, el: 15, d: 104, cel: [0, 20, 0], fov: 28 },
    { t: pok + 0.1, az: 38, el: 16, d: 92, cel: [1, 19.4, 3], fov: 28 },
    { t: ety - 0.05, az: 32, el: 24, d: 42, cel: [2.4, 13.4, 16], fov: 28 },
    { t: gil + 0.35, az: 24, el: 25, d: 34, cel: [2.6, 12.8, 18], fov: 28 },
    { t: odk + 0.12, az: 24, el: 13, d: 14, cel: [2.7, 13.5, 20.3], fov: 28 },
    { t: wys - 0.12, az: 12, el: 14, d: 15.5, cel: [2.6, 13.3, 20.3], fov: 28 },
    { t: gor - 0.2, az: 4, el: 22, d: 31, cel: [2.6, 13.8, 19.6], fov: 28 },
    { t: s5 + 0.3, az: -10, el: 24, d: 21, cel: [2.2, 12.5, 19.6], fov: 28 },
    { t: zet, az: -16, el: 20, d: 14, cel: [-0.4, 12.4, 19.6], fov: 28 },
    { t: ZK - 0.1, az: 14, el: 20, d: 14, cel: [5.6, 12.4, 19.6], fov: 28 },
    { t: s6 - 0.1, az: 6, el: 18, d: 19, cel: [2.7, 12.5, 19.6], fov: 28 },
  ]
  const p4: Poza = (d, t) => {
    const c = lot(t, k4)
    d.otworz(k(t, pok - 0.12, pok + 0.42, IO))
    otwarta(d, 0.8 * k(t, pok + 0.4, ety - 0.02, IO))
    const w = k(t, ety + 0.02, gil + 0.4, Easing.bezier(0.5, 0, 0.3, 1))
    const dl = lerp(S_TNIJ + 4.6, -10, w)
    d.etykiety({ posuw: dl + 4 * SKOK, wystaje: dl, druk: 'druk' })
    const sr = 2.3 * k(t, odk + 0.1, sru + 0.34, Easing.bezier(0.3, 0, 0.7, 1)) + 26 * k(t, sru + 0.34, sru + 0.66, IN)
    const os = 3.2 * k(t, wys, wys + 0.3, IO) + 18 * k(t, wys + 0.34, gor + 0.12, IN)
    const x = xP(t)
    d.op.pokazGilotyne({ noz: lerp(ZACIETE, 0.9, k(t, gor, s5 + 0.3)), srubaCm: sr, oslonaCm: os, klej: t < zet ? -99 : x })
    d.op.sruba.visible = sr < 27
    bezPradu(d)
    const noz = lerp(ZACIETE, 0.9, k(t, gor, s5 + 0.3))
    // patyczek nadlatuje, zawisa przy „alkoholem” i przejeżdża po obu skosach
    if (t > s5 + 0.05) {
      const pr = k(t, zet, zet + 0.1) * (1 - k(t, ZK - 0.1, ZK))
      const od = 9 * (1 - k(t, s5 + 0.05, alk, OUT)) + 1.5 * (1 - k(t, zet - 0.22, zet, IN)) + 12 * k(t, ZK + 0.02, ZK + 0.36, IN)
      patyk(d, x, noz, od, 0.1 * Math.sin(t * 36) * pr, 0.6 + 0.06 * Math.sin(t * 36) * pr)
      if (t > ZK + 0.4) d.patyczek.visible = false
    }
    const wl = wlasne(d)
    naloz(wl.mokre, XL, t < zet ? XL : t < ZK ? x : XP, 0.3 * (1 - k(t, T(5, 'poczekaj'), s6 - 0.2)))
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: s4 - 0.02, poza: p4 })
  przetnij(B, s4 - 0.02, pOz, { x: 960, y: 640, kat: -9 }, { obrot: -7 })
  B.napis('etykiety z gilotyny', T(4, 'wyjmij') - 0.02, odk - 0.12)
  B.napis('odkręć śrubę', odk - 0.02, wys - 0.2)
  B.napis('osłona do góry', wys - 0.06, s5 - 0.02, { y: 912 })
  // kropka siedzi na środku wacika także wtedy, gdy patyczek dopiero zbliża się do ostrza
  const odW = (t: number) => 1.5 * (1 - k(t, zet - 0.22, zet, IN))
  B.podpis('alkohol izopropylowy', (t) => [xP(t), krawedz(xP(t)) + 1.45 + 0.5 * odW(t), 20.2 + odW(t)], alk - 0.02, T(5, 'klej') - 0.16, 420, 270)
  B.napis('oba ostrza', T(5, 'obu') - 0.06, T(5, 'poczekaj') - 0.06)
  B.napis('poczekaj, aż wyschną', T(5, 'poczekaj') - 0.02, s6 - 0.12)
  B.dz('pokrywa', pok + 0.1, 0.8)
  B.dz('dzwignia', pok + 0.56, 0.6)
  B.dz('wysun', ety + 0.25, 0.7)
  B.dz('pokretlo', odk + 0.2, 0.8)
  B.dz('pokretlo', sru + 0.1, 0.7)
  B.dz('klik', sru + 0.36, 0.5)
  B.dz('wysun', wys + 0.12, 0.7)
  B.dz('szum', gor, 0.4)
  B.dz('szum', s5 + 0.3, 0.3)
  for (const x of [0.1, 0.5, 0.9, 1.3]) if (zet + x < ZK - 0.1) B.dz('wysun', zet + x, 0.35)
  B.dz('powietrze', T(5, 'poczekaj') + 0.3, 0.35)

  // ═════ 6–7a. Olej: cienko, nadmiar precz; osłona i śruba wracają ═════
  const s7 = S(7)
  const OL0 = T(6, 'ostrza') - 0.05
  const OL1 = T(6, 'oleju') + 0.2
  const nad = T(6, 'nadmiar')
  const N0 = nad + 0.18
  const N1 = T(6, 'zetrzyj') + 0.42
  const osl = T(7, 'osłonę')
  const dok = T(7, 'dokręć')
  const sr7 = T(7, 'śrubę')
  const pod = T(7, 'podłącz')
  const NZ6 = 0.9
  const xO = (t: number) => lerp(XP - 0.25, XL + 0.25, k(t, OL0, OL1, PRZEJ))
  const xN = (t: number) => lerp(XL + 0.25, XP - 0.25, k(t, N0, N1, PRZEJ))
  const k6: Kl[] = [
    { t: s6 - 0.1, az: 34, el: 16, d: 15, cel: [5.4, 12.4, 19.6], fov: 28 },
    { t: OL0, az: 28, el: 17, d: 13, cel: [5.6, 12.4, 19.6], fov: 28 },
    { t: OL1 - 0.05, az: -12, el: 20, d: 14, cel: [-0.2, 12.4, 19.6], fov: 28 },
    { t: nad - 0.1, az: -4, el: 12, d: 11.5, cel: [2.2, 12.1, 19.6], fov: 28 },
    { t: N1, az: 14, el: 18, d: 16, cel: [3.6, 12.3, 19.6], fov: 28 },
    { t: osl - 0.1, az: 18, el: 22, d: 30, cel: [2.6, 13.6, 19.6], fov: 28 },
    { t: dok, az: 26, el: 14, d: 17, cel: [2.7, 13.4, 20.2], fov: 28 },
    { t: pod, az: 34, el: 13, d: 15, cel: [2.7, 13.4, 20.2], fov: 28 },
  ]
  const p6: Poza = (d, t) => {
    const c = lot(t, k6)
    d.otworz(1)
    otwarta(d, 0.8)
    d.etykiety({ posuw: 4 * SKOK - 10, wystaje: -10, druk: 'druk' })
    const x = xO(t)
    const x2 = xN(t)
    const os = 22 * (1 - k(t, osl - 0.22, osl + 0.22, IN))
    const sr = 24 * (1 - k(t, osl + 0.22, dok - 0.02, OUT)) + 2.3 * (1 - k(t, dok, sr7 + 0.36, Easing.bezier(0.3, 0, 0.7, 1)))
    d.op.pokazGilotyne({ noz: NZ6, oslonaCm: os, srubaCm: sr })
    d.op.sruba.visible = t > osl + 0.2
    bezPradu(d)
    const wl = wlasne(d)
    // najpierw gruba warstwa, po drugim przejściu patyczka zostaje cienka
    const gr = 0.8
    const ci = 0.45
    if (t < N0) naloz(wl.olej, x, XP, t < OL0 ? 0 : gr)
    else {
      naloz(wl.olej, x2, XP, t < N1 ? gr : 0)
      naloz(wl.mokre, XL, x2, ci)
      ;(wl.mokre.material as THREE.MeshPhysicalMaterial).color.set(OLEJ)
    }
    if (t < N0) (wl.mokre.material as THREE.MeshPhysicalMaterial).color.set('#DCEFF7')
    if (t >= N1) naloz(wl.mokre, XL, XP, ci)
    // nadmiar spływa w środek litery V
    const kr = k(t, OL1 - 0.3, nad + 0.1) * (x2 > XS ? 0 : 1)
    wl.kropla.visible = kr > 0.02
    wl.kropla.scale.set(0.27 * kr, 0.32 * kr, 0.14 * kr)
    wl.kropla.position.set(XS, 10.66 - 0.16 * kr, 19.52)
    if (t < OL1 + 0.4) patyk(d, x, NZ6, 8 * (1 - k(t, s6 + 0.04, OL0, OUT)) + 9 * k(t, OL1 + 0.02, OL1 + 0.36, IN), 0, 0.45)
    else if (t > nad - 0.2 && t < N1 + 0.4) patyk(d, x2, NZ6, 9 * (1 - k(t, nad - 0.2, N0, OUT)) + 12 * k(t, N1 + 0.02, N1 + 0.36, IN), 0.08 * Math.sin(t * 36) * k(t, N0, N0 + 0.1), 0.6)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: s6, poza: p6 })
  przetnij(B, s6, p4, { x: 960, y: 420, kat: 7 }, { obrot: 6, zLewej: true })
  B.napis('olej silikonowy', T(6, 'cienką') - 0.06, T(6, 'silikonowego') + 0.5)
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
    { t: WLA - 0.12, az: -160, el: 7, d: 18, cel: [W[0], W[1], W[2]], fov: 28 },
    { t: c8 + 0.2, az: -150, el: 8, d: 20, cel: [W[0], W[1] + 0.6, W[2]], fov: 28 },
  ]
  const p7: Poza = (d, t) => {
    d.op.pokazGilotyne({ noz: ZACIETE })
    d.dod.wlacznik(k(t, WLA - 0.03, WLA + 0.03, (x) => x))
    kabel(d, 7.5 * (1 - k(t, c7, KAB, IN)))
    const c = lot(t, k7)
    const x = k(t, KAB, WLA - 0.1)
    return { kadr: c, ust: jasno({ cien: 0.36 * x, klucz: [-18, 34, -46], cienR: lerp(30, 12, x), cienCel: [lerp(GN[0], W[0], x), 8, lerp(GN[2], W[2], x)] }) }
  }
  B.ujecie({ od: c7, poza: p7 })
  przetnij(B, c7, p6, { x: 960, y: 600, kat: -12 }, { obrot: -8 })
  B.napis('podłącz kabel', pod - 0.02, KAB + 0.16)
  B.napis('włącz', T(7, 'włącz') - 0.04, c8 - 0.14)
  B.dz('wtyczka', KAB, 0.9)
  B.dz('przelacznik', WLA, 1)
  B.dz('prad', WLA + 0.12, 0.35)

  // ═════ 7c–8. Ostrze wraca samo, zielono, gilotyna znowu tnie; co 2–3 rolki ═════
  const s8 = S(8)
  const s9 = S(9)
  const WR = T(7, 'wróci') + 0.06
  const got = T(8, 'gotowe')
  const ZI = (z ? T(8, 'zielony') : got) - 0.2
  const OD = z ? got : got - 0.2 // od kiedy kadr jest szeroki, a kolor już pełny
  const dwie = T(8, 'dwie')
  const trzy = T(8, 'trzy')
  const C8: number[] = []
  for (let c = Math.ceil((OD + 0.3) * 2) / 2; c < s9 + 0.1; c += 0.5) C8.push(c)
  const AL2 = z ? T(9, 'dioda') - 0.05 : T(9, 'wraca') - 0.06
  const gil9 = T(9, 'gilotyna')
  const zgl = T(9, 'zgłoś')
  const KON = zgl - 0.1
  const k8: Kl[] = [
    { t: c8 - 0.05, az: -26, el: 30, d: 23, cel: [2.6, 12.2, 19.8], fov: 30 },
    { t: WR + 0.4, az: 4, el: 25, d: 18, cel: [2.6, 12.0, 19.8], fov: 30 },
    { t: s8 - 0.15, az: 8, el: 24, d: 19, cel: [2.6, 12.0, 19.8], fov: 30 },
    { t: s8 + 0.45, az: -10, el: 5, d: z ? 11 : 27, cel: z ? [-9.2, 25.3, 20.5] : [-8.1, 19.6, 21], fov: 27 },
    { t: ZI - 0.02, az: -3, el: 4, d: z ? 10 : 25, cel: z ? [-9.2, 25.3, 20.5] : [-8.1, 19.8, 21], fov: 27 },
    { t: OD + 0.22, az: 10, el: 5, d: 108, cel: [0, 23.2, 0], fov: 28 },
    { t: T(8, 'gilotynę') + 0.1, az: 5, el: 5, d: 105, cel: [0, 23.2, 0], fov: 28 },
    { t: dwie + 0.1, az: 12, el: 9, d: 154, cel: [33, 19.5, 0], fov: 28 },
    { t: s9 - 0.1, az: 17, el: 9, d: 152, cel: [34, 19.5, 0], fov: 28 },
    { t: AL2 + 0.1, az: -2, el: 5, d: z ? 40 : 60, cel: z ? [-5, 22, 14] : [-4, 18, 14], fov: 28 },
    { t: gil9 - 0.1, az: -8, el: 5, d: z ? 22 : 40, cel: z ? [-7.6, 23, 20] : [-4, 17, 20], fov: 28 },
    { t: gil9 + 0.5, az: 22, el: 22, d: 34, cel: [2.2, 12.6, 19], fov: 28 },
    { t: zgl, az: 30, el: 21, d: 30, cel: [2.2, 12.4, 19], fov: 28 },
  ]
  const KSL = T(8, 'co') - 0.02
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(OD + 0.45, k8, { dryf: 0 }), szer: 0.74 })
  const szarp9 = [AL2 + 0.5, gil9 + 0.4, gil9 + 0.95]
  const p8 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k8)
    const zle = t >= AL2
    let noz: number
    if (t < OD - 0.1) {
      d.etykiety({ posuw: S_TNIJ - 0.25 + 2 * SKOK, wystaje: S_TNIJ - 0.25, druk: 'druk' })
      noz = ZACIETE * (1 - k(t, WR - 0.12, WR + 0.22, IO)) + 0.03 * drga(t, WR + 0.22, 12, 12)
    } else if (!zle) {
      noz = praca(d, t, C8, OD)
      if (t > s9 + 0.1) noz = zaciete(d, t, s9 + 0.1) * k(t, s9 + 0.1, s9 + 0.16)
    } else noz = zaciete(d, t, AL2, szarp9)
    d.op.pokazGilotyne({ noz })
    const wl = wlasne(d)
    wl.szyba(Math.min(1, 0.16 + 0.84 * k(t, s8 - 0.1, s8 + 0.3), 1 - 0.84 * k(t, gil9 - 0.1, gil9 + 0.35)))
    if (zle) {
      panel(d, ZLE)
      d.pokaz(ALERT)
    } else {
      panel(d, poWlaczeniu(t - WLA))
      ekranPoWlaczeniu(d, t - WLA)
    }
    // rolki wtaczają się z prawej i stają obok drukarki
    ;[dwie - 0.1, dwie + 0.06, trzy + 0.02].forEach((a, i) => {
      const g = wl.rolki[i]
      if (t < a - 0.3 || t > s9 + 0.45) return
      const X = [28, 49.4, 70.8][i]
      const dr = 70 * (1 - k(t, a - 0.3, a + 0.3, OUT)) + 110 * k(t, s9 - 0.15, s9 + 0.35, IN)
      g.visible = true
      g.position.set(X + dr, 10.1, 4)
      g.children[0].rotation.x = dr / 10.1
    })
    s8w(d, c, oknoSlowa(t, OD + 0.22, T(8, 'gilotynę') + 0.2), '#FFFFFF', { dy: -0.9 * (1 - k(t, OD + 0.22, OD + 0.48, OUT)) })
    return c
  }
  const p8j: Poza = (d, t) => { const c = p8(d, t); return { kadr: c, ust: jasno(cien(c)) } }
  const p8z: Poza = (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZIEL, { ...cien(c), cienR: Math.max(cien(c).cienR ?? 40, t > dwie - 0.3 && t < s9 + 0.3 ? 70 : 0), cienCel: t > dwie - 0.3 && t < s9 + 0.3 ? [26, 8, 0] : cien(c).cienCel }) } }
  const p8c: Poza = (d, t) => { const c = p8(d, t); return { kadr: c, ust: czerwono(cien(c)) } }
  B.ujecie({ od: c8, poza: p8j })
  B.ujecie({ od: ZI, krag: { p: LED(0), dl: 0.25 }, poza: p8z })
  B.ujecie({ od: AL2, krag: { p: PP, dl: 0.34 }, poza: p8c })
  przetnij(B, c8, p7, { x: 960, y: 520, kat: 10 }, { obrot: 7, zLewej: true })
  const P9 = (): [number, number] => [1330, 830]
  polciecia(B, AL2, AL2 + 0.35, KON, p8c, P9, TLO)
  B.napis('ostrze samo wraca', ost7 + 0.1, s8 - 0.1)
  B.napis('co 2–3 rolki', KSL + 0.14, s9 - 0.16)
  B.napis('gilotyna do naprawy', gil9 - 0.04, KON - 0.14, { y: 912 })
  B.dz('wysun', WR - 0.05, 0.6)
  B.dz('klik', WR + 0.2, 0.9)
  B.dz('szum', s8 + 0.15, 0.4)
  B.dz('lampka', ZI + 0.02, 1)
  B.dz('uderzenie', OD + 0.24, 0.95)
  B.dz('druk', OD, 0.3, { dl: KSL - OD })
  C8.forEach((c) => c < s9 && B.dz('ciecie', c, c < KSL + 0.1 ? 0.5 : 0.22))
  for (const a of [dwie + 0.1, trzy + 0.22]) B.dz('uderzenie', a, 0.5)
  B.dz('klik', AL2, 0.9)
  B.dz('prasa', AL2, 0.7)
  B.dz('uderzenie', AL2 + 0.3, 0.7)
  for (const x of szarp9) B.dz('klik', x + 0.06, 0.45)
  B.dz('szum', gil9 + 0.2, 0.4)

  // ═════ 9. Zgłoszenie: kadr zostaje docięty do końca ═════
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: PP, reszta: (d) => d.op.pokazGilotyne({}) })
  const kon = B.U[B.U.length - 1]
  kon.krag = undefined
  kon.od = KON
  przetnij(B, KON, p8c, { x: 1330, y: 830, kat: 0 }, { obrot: -6, od: 0.35 })
  return q
}

export const Zt231CutterError = utworzFilm('ZT231', gilotyna)
export const Zt111Gilotyna = utworzFilm('ZT111', gilotyna)
