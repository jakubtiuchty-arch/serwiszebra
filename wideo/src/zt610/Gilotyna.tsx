import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { plotno, tekstura } from '../zt231/model'
import { CZERW, bieg, czerwono, jasno, lot, type Kl } from '../zt231/Film'
import { ALERTY, type StanEkranu } from './ekrany'
import { ET_X, EKR, EKR_Z, GIL, GIL_W, IX, IY, SKOK, SZER_W, WAL, ZLACZA, naPanelu, ostrzeY, tor, type Drukarka, type Wersja } from './model'
import { M, NAW_KAT, ZIEL, ZOLTE, cien, ekranPoWlaczeniu, haslo, miesz, oknoSlowa, otwarta, panel, poWlaczeniu, scenaKoncowa, tylkoPustka, utworzFilm, zalane, type Budowa, type Koniec, type St } from './Zestaw'
import type { Poza } from './Zasoby'

// „Cutter Error” na ZT610 i ZT620: ostrze gilotyny stanęło na drodze etykiet.
// Motyw: cięcie. Ostrze ma kształt płytkiego V i jedzie z dołu do góry: najpierw tną końce, na końcu środek. Tak samo cięty jest kadr:
// dwie linie biegną od brzegów do środka, dolna część starej sceny spada. Gdy ostrze staje w połowie, kadr też jest przecięty tylko z boków:
// oba dolne rogi zwisają, środek trzyma. W ciszy muzyki (9,5–14 s) drukarka jest bez prądu. Po włączeniu ta sama linia V, najpierw czerwona,
// zjeżdża razem z ostrzem na miejsce i zielenieje (37,5 s / 38,5 s).
// Moduł gilotyny według instrukcji: osłona schodzi do góry po odkręceniu jednej śruby radełkowanej. Dioda Cutter Error: STATUS czerwony.
// Cały moduł siedzi w grupie d.srodek: punkty do kamery i podpisów przez M(). ZT620 ma ostrze i etykiety szersze (GIL_W, SZER_W).

const ALERT: StanEkranu = ALERTY.cutter
const GOTOWA: StanEkranu = { e: 'home', stan: 'idle' }
/** wysokość zablokowanego ostrza (0 = opuszczone, 1 = cięcie): oba brzegi etykiety przecięte, środek trzyma */
const ZACIETE = 0.6
/** zwis etykiet za gilotyną: schodzą po pochyłym wierzchu obudowy */
const UG = 0.55
const S_TNIJ = (() => {
  let s = 0
  while (tor(s, UG)[0] < GIL.zn - 0.05) s += 0.01
  return s
})()
/** wysokość etykiety przy ostrzu */
const Y_ET = tor(S_TNIJ, UG)[1]
/** wymiary zależne od szerokości modelu: XL..XP = ostrze, XS = środek litery V, XA = za półką wspornika (z lewej ostrze zasłania blaszka) */
const geo = (w: Wersja) => {
  const G = GIL_W[w]
  return {
    XL: G.xs - G.pol,
    XP: G.xs + G.pol,
    XS: G.xs,
    XA: G.xp[0] + 2.1,
    SR: G.sr,
    /** pół szerokości nieprzeciętego środka etykiety przy zaciętym ostrzu */
    CALE: ((Y_ET - ostrzeY(G.xs, ZACIETE, w)) * G.pol) / G.v,
    /** prawy brzeg etykiet */
    ET: ET_X + SZER_W[w],
    y: (x: number, noz: number) => ostrzeY(x, noz, w),
  }
}

// ───────────────────────── własne części: warstwy na ostrzu i na górnej krawędzi ─────────────────────────

const N_WAR = 140
const N_PRZ = 12
const OLEJ = '#F3E9CF'
/** naklejka na wierzchu głowicy ma w modelu polygonOffset: patrzona z ukosa przebijała się przez taśmę jako biała kreska */
const NAKL = new WeakSet<Drukarka>()
const naklejkaPodTasma = (d: Drukarka) => {
  if (NAKL.has(d)) return
  NAKL.add(d)
  d.glowica.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
    if (m?.polygonOffset && (o as THREE.Mesh).geometry.type === 'PlaneGeometry') m.polygonOffset = false
  })
}

type Warstwy = Record<'olej' | 'mokre' | 'mokreG' | 'klej' | 'klejG' | 'kropla', THREE.Mesh>
/** szyba(x): krycie osłony (1 = blacha, mniej = przezroczysta, widać przez nią ostrze) */
type Wlasne = Warstwy & { szyba: (kryc: number) => void }
const WL = new WeakMap<Drukarka, Wlasne>()
const wlasne = (d: Drukarka): Wlasne => {
  const jest = WL.get(d)
  if (jest) return jest
  naklejkaPodTasma(d)
  const noz = d.gil.noz
  const { XL, XP, y: ostrzeW } = geo(d.wersja)
  /** pasek na płaszczyźnie z: dolny brzeg y0(x), wysokość wys; na ostrzu liczony w układzie noża (czubek V w y = 0) */
  const pasek = (y0: (x: number) => number, z: number, wys: number, wyp: number, kol: (q: number) => [number, number, number, number]) => {
    const g = new THREE.BufferGeometry()
    const P: number[] = []
    const K: number[] = []
    const UV: number[] = []
    const I: number[] = []
    for (let i = 0; i <= N_WAR; i++) {
      const x = lerp(XL, XP, i / N_WAR)
      for (let j = 0; j <= N_PRZ; j++) {
        const q = j / N_PRZ
        P.push(x, y0(x) + wys * q, z + wyp * Math.sin(Math.PI * q))
        K.push(...kol(q))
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
  const V = (x: number) => ostrzeW(x, 0) - GIL.dol
  // ciecz widać po błysku, nie po kolorze: przezroczysta warstwa z białą smugą
  const ciecz = (q: number): [number, number, number, number] => {
    const bl = Math.exp(-(((q - 0.68) / 0.08) ** 2))
    return [1, 1, 1, clamp01(0.3 * k(q, 0, 0.12) + 0.7 * bl) * (1 - k(q, 0.94, 1))]
  }
  const warstwa = (kolor: string, y0: (x: number) => number, z: number, wys: number, rodzic: THREE.Object3D) => {
    const m = new THREE.Mesh(pasek(y0, z, wys, 0.05, ciecz), new THREE.MeshPhysicalMaterial({ color: kolor, vertexColors: true, transparent: true, opacity: 0, roughness: 0.04, clearcoat: 1, depthWrite: false }))
    m.renderOrder = 3
    m.userData.K = Float32Array.from(m.geometry.attributes.color.array)
    m.visible = false
    rodzic.add(m)
    return m
  }
  const olej = warstwa(OLEJ, (x) => V(x) - 0.62, GIL.zn + 0.02, 0.62, noz)
  const mokre = warstwa('#DCEFF7', (x) => V(x) - 0.62, GIL.zn + 0.024, 0.62, noz)
  const G0 = GIL.tn + 0.02
  const mokreG = warstwa('#DCEFF7', () => G0, 21.13, 0.5, d.gilotyna)
  // klej z etykiet: matowe, żółtawe plamy przy krawędziach
  const plamy = (ziarno: number) => {
    const kk = plotno(2048, 128)
    const c = kk.getContext('2d')!
    let l = ziarno
    const los = () => (l = (l * 16807) % 2147483647) / 2147483647
    const sk = Math.round(9 * (XP - XL) / 13) // skupiska plam co ok. 1,4 cm
    for (let i = 0; i < 26 * sk; i++) {
      // skupiska plam z przerwami: klej zbiera się tam, gdzie ostrze cięło
      const x = (Math.floor(los() * sk) + 0.5 + 0.55 * (los() - 0.5)) * (2048 / sk)
      const y = 128 * (0.12 + 0.62 * los() ** 1.8)
      const r = 4 + 20 * los() ** 2
      const gr = c.createRadialGradient(x, y, 0, x, y, r)
      const a = 0.3 + 0.45 * los()
      gr.addColorStop(0, `rgba(150,140,116,${a})`)
      gr.addColorStop(0.65, `rgba(148,138,114,${a * 0.6})`)
      gr.addColorStop(1, 'rgba(148,138,114,0)')
      c.fillStyle = gr
      c.save()
      c.translate(x, y)
      c.scale((2.4 * 9) / sk, 1)
      c.translate(-x, -y)
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
      c.restore()
    }
    return tekstura(kk)
  }
  const brud = (y0: (x: number) => number, z: number, wys: number, ziarno: number, rodzic: THREE.Object3D) => {
    const m = new THREE.Mesh(pasek(y0, z, wys, 0, () => [1, 1, 1, 1]), new THREE.MeshStandardMaterial({ map: plamy(ziarno), transparent: true, roughness: 0.75, depthWrite: false }))
    m.renderOrder = 2
    m.visible = false
    rodzic.add(m)
    return m
  }
  const klej = brud((x) => V(x) - 0.66, GIL.zn + 0.016, 0.66, 29, noz)
  const klejG = brud(() => G0, 21.126, 0.45, 71, d.gilotyna)
  const kropla = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), new THREE.MeshPhysicalMaterial({ color: OLEJ, roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.55 }))
  kropla.visible = false
  noz.add(kropla)
  // osłona ze śrubą: te same bryły z przezroczystymi kopiami materiałów
  const siatki: { m: THREE.Mesh; a: THREE.Material; b: THREE.Material }[] = []
  for (const g of [d.gil.oslona, d.gil.sruba])
    g.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const b = (m.material as THREE.Material).clone()
      b.transparent = true
      b.depthWrite = false
      siatki.push({ m, a: m.material as THREE.Material, b })
    })
  const szyba = (kryc: number) =>
    siatki.forEach((q) => {
      q.m.material = kryc < 0.995 ? q.b : q.a
      q.b.opacity = kryc
      q.m.castShadow = kryc > 0.6
    })
  const war: Warstwy = { olej, mokre, mokreG, klej, klejG, kropla }
  const w: Wlasne = { ...war, szyba }
  d.poZeruj.push(() => {
    for (const m of Object.values(war)) m.visible = false
    szyba(1)
  })
  WL.set(d, w)
  return w
}
/** warstwa widoczna na odcinku od xa do xb */
const naloz = (w: Wersja, m: THREE.Mesh, xa: number, xb: number, kryc: number) => {
  const { XL, XP } = geo(w)
  const i = (x: number) => Math.round(clamp01((x - XL) / (XP - XL)) * N_WAR)
  const [a, b] = [i(xa), i(xb)]
  m.visible = b > a && kryc > 0.005
  m.geometry.setDrawRange(a * 6 * N_PRZ, (b - a) * 6 * N_PRZ)
  ;(m.material as THREE.MeshStandardMaterial).opacity = kryc
  // ciecz kończy się miękko (0,5 cm), a nie równym pionowym brzegiem
  const K0 = m.userData.K as Float32Array | undefined
  if (!K0 || !m.visible) return
  const kol = m.geometry.attributes.color as THREE.BufferAttribute
  for (let j = a; j <= b; j++) {
    const brzeg = Math.min(1, ((j - a) * (XP - XL)) / N_WAR / 0.5, ((b - j) * (XP - XL)) / N_WAR / 0.5)
    for (let q = 0; q <= N_PRZ; q++) kol.setW(j * (N_PRZ + 1) + q, K0[(j * (N_PRZ + 1) + q) * 4 + 3] * brzeg)
  }
  kol.needsUpdate = true
}
/** bez osłony i śruby (ujęcia „przekrojowe”, zawsze pod pełnym cięciem kadru) */
const bezOslony = (d: Drukarka, noz: number) => d.gilotynaUstaw({ oslona: 1, sruba: 99, noz })
/** patyczek (układ mechanizmu) dotyka punktu (x, y) na płaszczyźnie z; od = odległość; trzonek w lewo, w górę i do widza */
const KIER = new THREE.Vector3(-0.5, 0.5, 0.7).normalize()
const patyk = (d: Drukarka, x: number, y: number, z: number, od: number, kiw = 0) => {
  const r = 0.62 + od
  d.patyczek.visible = true
  d.patyczek.position.set(x + KIER.x * r, y + KIER.y * r, z + KIER.z * r)
  d.patyczek.rotation.set(-Math.atan2(KIER.y, KIER.z), Math.asin(KIER.x) + kiw, 0)
}

// ───────────────────────── etykiety: wysuw, cięcie, odcięty kawałek ─────────────────────────

/** ostrze przy cięciach w chwilach C (0..1) */
const ostrze = (t: number, C: number[]) => C.reduce((m, c) => Math.max(m, k(t, c - 0.08, c, IN) * (1 - k(t, c + 0.09, c + 0.22))), 0)
/** długość wysunięcia za linią cięcia w chwili t; po każdym cięciu od nowa */
const wysuw = (t: number, C: number[], a: number, dl = SKOK) => {
  let p = a
  for (const c of C) {
    if (t < c) return dl * k(t, p, c - 0.08, Easing.bezier(0.3, 0, 0.5, 1))
    p = c + 0.16
  }
  return 0
}
/** etykieta za gilotyną: w = ile cm za ostrzem */
const zaNozem = (d: Drukarka, w: number, druk: 'druk' | 'adres' = 'druk') => d.etykiety({ posuw: S_TNIJ + w + 2 * SKOK, wystaje: S_TNIJ + w, druk, ugiecie: UG })
/** odcięty kawałek etykiety: zjeżdża po wierzchu obudowy i spada na blat przed drukarką */
const kawalek = (d: Drukarka, i: number, dt: number, bok = 0) => {
  const g = d.tasmy[i]
  g.g.visible = dt >= 0
  if (dt < 0) return
  const sm = S_TNIJ + SKOK / 2
  const [zc, yc] = tor(sm, UG)
  const LAD = 0.42 // po tylu sekundach leży na blacie
  const u = Math.min(dt, LAD) / LAD
  const y = lerp(yc, -0.3 + 0.05 * i, u ** 2.2) // grupa mechanizmu stoi 0,4 cm wyżej, więc blat to y = −0,4
  const z = zc + 11 * u + 3 * (1 - Math.exp(-Math.max(0, dt - LAD) * 14))
  const pl = k(dt, 0.08, LAD)
  const a = -0.75 * Math.sin(Math.PI * clamp01(u))
  g.g.position.x = bok * u * 5
  g.ustaw(S_TNIJ, S_TNIJ + SKOK, (s) => {
    const [z1, y1] = tor(s, UG)
    const [rz, ry] = [lerp(z1 - zc, s - sm, pl), lerp(y1 - yc, 0, pl)]
    return [z + rz * Math.cos(a) - ry * Math.sin(a), y + rz * Math.sin(a) + ry * Math.cos(a)]
  }, ET_X, S_TNIJ + SKOK, 'druk', d.SZ)
}
/** praca gilotyny: etykiety wychodzą, w chwilach C są odcinane i spadają (najwyżej 3 cięcia na ujęcie); zwraca położenie ostrza */
const praca = (d: Drukarka, t: number, C: number[], a: number) => {
  zaNozem(d, wysuw(t, C, a))
  C.forEach((c, i) => kawalek(d, i % 3, t - c, [-0.35, 0.4, 0.05][i % 3]))
  return ostrze(t, C)
}
/** etykieta zatrzymana na ostrzu: ostrze próbuje ruszyć i odpuszcza; zwraca jego położenie */
const W_ZAC = 4.3
const zaciete = (d: Drukarka, t: number, od: number, szarp: number[] = []) => {
  const p = szarp.reduce((s, x) => s + 0.22 * k(t, x, x + 0.1) * (1 - k(t, x + 0.12, x + 0.3)), 0)
  zaNozem(d, W_ZAC + p + 0.05 * drga(t, od, 14, 9))
  return ZACIETE + 0.05 * drga(t, od, 13, 8) + szarp.reduce((s, x) => s + 0.05 * drga(t, x, 15, 12), 0)
}

// ───────────────────────── cięcie kadru linią ostrza ─────────────────────────

/** linia cięcia: środek litery V (x, y) i o ile px wyżej są brzegi kadru */
type Ciecie = { x?: number; y: number; v?: number }
const PX = 1700
const naLinii = (l: Ciecie, x: number) => l.y - ((l.v ?? 120) * Math.abs(x - (l.x ?? 960))) / 960
const pas = (l: Ciecie, dol: boolean) => {
  const { x = 960, y } = l
  const [a, b] = [x - PX, x + PX]
  const z = dol ? 3400 : -3400
  return `M${a} ${naLinii(l, a).toFixed(1)}L${x} ${y.toFixed(1)}L${b} ${naLinii(l, b).toFixed(1)}V${z}H${a}Z`
}
/** dwie białe linie biegną od brzegów kadru do środka (jak ostrze); f0..f1 = przebyta droga, cel = odstęp końca od środka (px) */
const Kreska: React.FC<{ l: Ciecie; f0?: number; f1: number; kryc?: number; cel?: number }> = ({ l, f0 = 0, f1, kryc = 1, cel = 0 }) => {
  const { x = 960 } = l
  const p = (zn: number, f: number) => {
    const X = lerp(zn < 0 ? -40 : 1960, x + zn * cel, f)
    return `${X.toFixed(1)} ${naLinii(l, X).toFixed(1)}`
  }
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: kryc }}>
      {[-1, 1].map((zn) => (
        <path key={zn} d={`M${p(zn, f0)}L${p(zn, f1)}`} stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" fill="none" />
      ))}
    </svg>
  )
}
/** Stara scena przecięta w chwili t: dolna część spada, górna ucieka w górę. Wywołać zaraz po dodaniu nowej sceny. */
const DL_CIE = 0.5
const przetnij = (B: Budowa, t: number, stara: Poza, l: Ciecie, o: { obrot?: number; od?: number; g?: number } = {}) => {
  const { obrot = 5, od = 0, g = 0.8 } = o
  const pocz = `${l.x ?? 960}px ${l.y}px`
  B.ujecie({
    od: t,
    doo: t + DL_CIE,
    sc: () => pas(l, false),
    poza: stara,
    styl: (tt) => ({ transform: `translateY(${(-1500 * k(tt, t + 0.05, t + DL_CIE, Easing.in(Easing.poly(2.4)))).toFixed(1)}px)` }),
  })
  B.ujecie({
    od: t,
    doo: t + DL_CIE,
    sc: () => pas(l, true),
    poza: stara,
    styl: (tt) => {
      const x = k(tt, t, t + DL_CIE, Easing.in(Easing.quad))
      return { transformOrigin: pocz, transform: `translate(0px,${(14 * k(tt, t, t + 0.05) + 1500 * x).toFixed(1)}px) rotate(${(obrot * x).toFixed(2)}deg)` }
    },
  })
  B.N.push({ od: t - 0.1, doo: t + 0.1, el: (tt) => <Kreska l={l} f0={od} f1={lerp(od, 1, k(tt, t - 0.1, t, (v) => v))} kryc={1 - k(tt, t + 0.02, t + 0.1)} /> })
  B.dz('ciecie', t, g)
}
/** Kadr przecięty tylko z boków: oba dolne rogi zwisają na zawiasie, środek trzyma. P(t) = linia i pół szerokości nieprzeciętego środka. */
type Nac = Ciecie & { pol: number }
const nacieta = (B: Budowa, st: number, od: number, doo: number, poza: Poza, P: (t: number) => Nac, kolor: string, wisi = false) => {
  const kat = (t: number, zn: number) => (3.6 * (wisi ? 1 : k(t, od, od + 0.16, OUT)) + (wisi ? 0 : 1.1 * drga(t, od + 0.04, 5, 5)) + 0.14 * Math.sin(t * 2.3 + zn)) * (1 - k(t, doo - 0.18, doo - 0.08, IN))
  const zaw = (q: Nac, zn: number) => (q.x ?? 960) + zn * q.pol
  for (const zn of [-1, 1]) {
    B.ujecie({
      od,
      doo,
      poza,
      sc: (t) => {
        const q = P(t)
        const x = zaw(q, zn)
        const b = zn < 0 ? -60 : 1980
        return `M${x.toFixed(1)} ${naLinii(q, x).toFixed(1)}L${b} ${naLinii(q, b).toFixed(1)}V1300H${x.toFixed(1)}Z`
      },
      styl: (t) => {
        const q = P(t)
        const x = zaw(q, zn)
        return { transformOrigin: `${x.toFixed(1)}px ${naLinii(q, x).toFixed(1)}px`, transform: `skewY(${(zn * kat(t, zn)).toFixed(3)}deg)` }
      },
    })
    B.N.push({
      od,
      doo,
      el: (t) => {
        const q = P(t)
        const x = zaw(q, zn)
        const b = zn < 0 ? -2 : 1922
        const h = Math.tan((Math.max(0, kat(t, zn)) * Math.PI) / 180) * Math.abs(b - x)
        const [y0, y1] = [naLinii(q, x), naLinii(q, b)]
        if (h < 1.5) return null
        return (
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            <path d={`M${x} ${y0}L${b} ${y1 - 0.5}V${y1 + h + 0.5}Z`} fill={kolor} />
          </svg>
        )
      },
    })
  }
  // linie ostrza wjeżdżają z obu stron i stają w połowie drogi (wisi = kadr od początku ujęcia jest już nacięty)
  if (wisi) return
  B.N.push({ od: st - 0.1, doo: od + 0.1, el: (t) => <Kreska l={P(t)} f1={k(t, st - 0.1, st, (v) => v)} cel={P(t).pol} kryc={1 - k(t, od, od + 0.1)} /> })
}
/** krawędź ostrza narysowana na wierzchu: od końców do środka; noz i kolor mogą się zmieniać w czasie */
const obrys = (B: Budowa, a: number, b: number, noz: number | ((t: number) => number), kol: (t: number) => string = () => CZERW) =>
  B.N.push({
    od: a,
    doo: b,
    el: (t, c) => {
      const G = geo(B.H.w)
      const n = typeof noz === 'number' ? noz : noz(t)
      const P = [G.XL, G.XS, G.XP].map((x) => naEkran(c, M(x, G.y(x, n), GIL.zn + 0.02)))
      const u = k(t, a, a + 0.4, IO)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, b - 0.14, b) }}>
          {[['#FFFFFF', 16], [kol(t), 8]].map(([kk, g], j) =>
            [0, 2].map((i) => (
              <path key={`${j}${i}`} d={`M${P[i][0].toFixed(1)} ${P[i][1].toFixed(1)}L${lerp(P[i][0], P[1][0], u).toFixed(1)} ${lerp(P[i][1], P[1][1], u).toFixed(1)}`} fill="none" stroke={kk as string} strokeWidth={g} strokeLinecap="round" opacity={u > 0 ? 1 : 0} />
            ))
          )}
        </svg>
      )
    },
  })

const bezPradu = (d: Drukarka) => {
  panel(d, [null, null, null, null, null])
  d.pokaz(null, 0)
}
// gniazdko za drukarką (lico patrzy do tyłu i w lewo, w stronę kamery stojącej za drukarką) i kabel do niego
const GN: V3 = [-38, 12, -46]
const GN_K = (-160 * Math.PI) / 180
const kabel = (d: Drukarka, wys: number) => {
  const v = [Math.sin(GN_K), Math.cos(GN_K)]
  d.dod.sciana(GN, GN_K)
  d.dod.zasilanie(1, { poz: [GN[0] + v[0] * (wys - 1.45), GN[1] - 0.03 * wys * wys, GN[2] + v[1] * (wys - 1.45)], obrY: GN_K, obrX: -0.025 * wys }, [[-6.6, 3.4, -36], [-6.4, 0.9, -41], [-8.5, 0.55, -48], [-18, 0.55, -55], [-27, 0.55, -58], [-36 + 0.5 * wys, 0.8, -58 - 0.5 * wys]])
}
const SW = ZLACZA.wlacznik

const gilotyna = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { W } = H
  const { XL, XP, XS, XA, CALE, SR } = geo(H.w)
  const ost0 = (x: number, noz: number) => ostrzeY(x, noz, H.w)
  // ZT620 jest szersza: kadry ogólne z większej odległości (F), kadry na całe ostrze jeszcze dalej (Q)
  const F = H.z620 ? 1.13 : 1
  const Q = H.z620 ? 1.42 : 1
  const PW = W / 2
  /** Cutter Error: świeci tylko STATUS, na czerwono */
  const ZLE: St[] = ['r', null, null, null, null]
  const OK: St[] = ['g', null, null, null, null]
  const OSTRZE: V3 = M(XS, ost0(XS, ZACIETE), GIL.zn)

  // ═════ 1. Ostrze tnie w rytm, trzecie cięcie przecina też kadr; potem alarm na całej drukarce ═════
  const C1 = [0.5, 1.0, 1.5]
  const C2 = [2.5, 3.0]
  const ALARM = T(1, 'cutter') - 0.12
  const s2 = S(2)
  const kA: Kl[] = [
    { t: 0, az: 30, el: 20, d: 25 * Q, cel: M(XS, 28.0, 22.4), fov: 30 },
    { t: 0.5, az: 20, el: 16, d: 21 * Q, cel: M(XS, 28.2, 22.4), fov: 30 },
    { t: 1.0, az: 10, el: 13, d: 20 * Q, cel: M(XS, 28.3, 22.4), fov: 30 },
    { t: 1.6, az: 2, el: 12, d: 22 * Q, cel: M(XS, 28.3, 22.4), fov: 30 },
  ]
  const pA: Poza = (d, t) => {
    d.barwiaca({})
    bezOslony(d, praca(d, t, C1, -0.1))
    panel(d, OK)
    const c = lot(t, kA)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  const kB: Kl[] = [
    { t: 1.45, az: 40, el: 14, d: 62 * F, cel: [2 + PW, 26, 12], fov: 28 },
    { t: 2.2, az: 24, el: 9, d: 92 * F, cel: [1 + PW, 24, 4], fov: 28 },
    { t: ALARM + 0.1, az: -3, el: 6, d: 118 * F, cel: [PW, 24.5, 0], fov: 28 },
    { t: s2 + 0.1, az: -8, el: 6, d: 115 * F, cel: [PW, 24.5, 0], fov: 28 },
  ]
  const s1 = haslo({ tx: 'CUTTER ERROR', ref: lot(ALARM + 0.4, kB, { dryf: 0 }), szer: 0.8 })
  const ostC2 = C2[C2.length - 1] + 0.16
  const pB = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, kB)
    d.barwiaca({})
    let noz = praca(d, t, C2, 1.5)
    if (t > ostC2) {
      zaNozem(d, W_ZAC * k(t, ostC2, ALARM - 0.1, Easing.bezier(0.3, 0, 0.5, 1)))
      noz = Math.max(noz, ZACIETE * k(t, ALARM - 0.12, ALARM - 0.04, IN))
    }
    d.gilotynaUstaw({ noz })
    panel(d, t < ALARM ? OK : ZLE)
    d.pokaz(t < ALARM ? GOTOWA : ALERT)
    s1(d, c, oknoSlowa(t, ALARM + 0.22, s2 - 0.08), '#FFFFFF', { dy: -0.9 * (1 - k(t, ALARM + 0.22, ALARM + 0.48, OUT)) })
    return c
  }
  const pBj: Poza = (d, t) => { const c = pB(d, t); return { kadr: c, ust: jasno(cien(c)) } }
  const pBc: Poza = (d, t) => { const c = pB(d, t); return { kadr: c, ust: czerwono(cien(c)) } }
  B.ujecie({ od: 0, poza: pA })
  B.ujecie({ od: 1.5, poza: pBj })
  B.ujecie({ od: ALARM, krag: { p: H.EKR, dl: 0.32 }, poza: pBc })
  przetnij(B, 1.5, pA, { y: 560, v: 110 }, { obrot: 4 })
  B.podpis('gilotyna', M(9.4 + W, 25.6, 25.0), T(1, 'gilotyną') - 0.05, ALARM - 0.5, 380, 150)
  for (const c of [0.5, 1.0]) B.dz('ciecie', c, 0.35)
  B.dz('druk', 0.02, 0.35, { dl: 1.4 })
  B.dz('szum', 1.7, 0.4)
  for (const c of C2) B.dz('ciecie', c, 0.25)
  B.dz('druk', ostC2, 0.3, { dl: 0.35 })
  B.dz('klik', ALARM - 0.04, 0.8)
  B.dz('lampka', ALARM, 0.9)
  B.dz('uderzenie', ALARM + 0.22, 1)

  // ═════ 2. Zbliżenie bez osłony: ostrze rusza i staje w połowie etykiety (6,0 s, wejście muzyki); kadr też wisi nacięty ═════
  const c2 = s2 - 0.02
  const STOP = 6.0
  const s3 = S(3)
  const CIECIE3 = s3 - 0.02
  const sta = T(2, 'status')
  const cze = T(2, 'czerwono')
  const PL: V3 = naPanelu(-9.0, 27.2, EKR_Z)
  const k2: Kl[] = [
    { t: c2 - 0.05, az: 34, el: 24, d: 30 * Q, cel: M(XS, 28.0, 22.4), fov: 28 },
    { t: 5.75, az: 18, el: 15, d: 21 * Q, cel: M(XS, 28.1, 22.2), fov: 28 },
    { t: STOP, az: 14, el: 14, d: 19 * Q, cel: M(XS, 28.1, 22.2), fov: 28 },
    { t: sta - 0.35, az: 8, el: 13, d: 17.5 * Q, cel: M(XS, 28.1, 22.2), fov: 28 },
    { t: sta + 0.14, az: -10, el: 5, d: 27, cel: PL, fov: 27 },
    { t: cze, az: -5, el: 4, d: 25, cel: PL, fov: 27 },
    { t: s3 + 0.1, az: 2, el: 4, d: 22, cel: naPanelu(-9.4, 27.8, EKR_Z), fov: 27 },
  ]
  const szarp = [T(2, 'drodze') + 0.1, T(2, 'etykiet') + 0.28]
  const p2: Poza = (d, t) => {
    const c = lot(t, k2)
    d.barwiaca({})
    let noz: number
    if (t < STOP) {
      zaNozem(d, lerp(0.3, W_ZAC, k(t, c2, STOP - 0.18, Easing.bezier(0.2, 0, 0.5, 1))))
      noz = ZACIETE * k(t, STOP - 0.14, STOP, (v) => v)
    } else noz = zaciete(d, t, STOP, szarp)
    bezOslony(d, noz)
    panel(d, ZLE)
    d.pokaz(ALERT)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: miesz(TLO, '#F6D9D6', k(t, STOP - 0.02, STOP + 0.25)) }) }
  }
  B.ujecie({ od: c2, poza: p2 })
  przetnij(B, c2, pBc, { y: 600, v: 130 }, { obrot: -4 })
  // nacięcie zaczyna się na wysokości ostrza i sięga tak daleko, jak przecięta jest etykieta; przy panelu schodzi niżej, żeby nie zasłaniać ekranu
  const naOstrzu = (c: Kadr) => {
    const [a, b, m] = [XS - CALE, XS + CALE, XS].map((x) => naEkran(c, M(x, Y_ET, GIL.zn)))
    return { x: m[0], y: m[1] + 6, pol: (b[0] - a[0]) / 2 }
  }
  const P2 = (t: number): Nac => {
    const q = naOstrzu(lot(Math.min(t, sta - 0.35), k2))
    const u = k(t, sta - 0.35, sta + 0.12)
    return { x: lerp(q.x, 960, u), y: lerp(q.y, 930, u), v: lerp(70, 90, u), pol: lerp(q.pol, 330, u) }
  }
  nacieta(B, STOP, STOP + 0.02, CIECIE3, p2, P2, CZERW)
  obrys(B, STOP + 0.35, sta - 0.2, ZACIETE)
  B.napis('ostrze na drodze etykiet', T(2, 'na') - 0.02, sta - 0.2)
  B.podpis('STATUS', naPanelu(IX[0] - 0.42, IY, EKR_Z), sta - 0.02, s3 - 0.12, -400, -20)
  B.dz('druk', c2 + 0.1, 0.35, { dl: 0.4 })
  B.dz('prasa', STOP, 0.9)
  B.dz('uderzenie', STOP, 0.8)
  for (const x of szarp) B.dz('klik', x + 0.05, 0.5)
  B.dz('lampka', sta, 0.7)

  // ═════ 3. Kadr docięty do końca (9,5 s, muzyka milknie): wyłącznik, kabel z gniazdka; ostrze jest ostre ═════
  const wyl = T(3, 'drukarkę') - 0.02
  const kab = T(3, 'kabel') + 0.04
  const ost3 = T(3, 'ostrze') - 0.12
  const ostre = T(3, 'ostre')
  const s4 = S(4)
  const gc: V3 = [GN[0] - 1.5, GN[1], GN[2] - 4]
  const SC: V3 = [SW[0], SW[1], SW[2]]
  const k3: Kl[] = [
    { t: CIECIE3 - 0.05, az: -140, el: 14, d: 46, cel: [SC[0], SC[1] + 2, SC[2]], fov: 28 },
    { t: wyl - 0.05, az: -154, el: 8, d: 33, cel: SC, fov: 28 },
    { t: wyl + 0.28, az: -160, el: 8, d: 32, cel: [SC[0] - 0.4, SC[1] - 0.3, SC[2]], fov: 28 },
    { t: kab - 0.14, az: -186, el: 10, d: 41, cel: gc, fov: 28 },
    { t: ost3 + 0.1, az: -194, el: 9, d: 34, cel: gc, fov: 28 },
  ]
  const p3: Poza = (d, t) => {
    d.gilotynaUstaw({ noz: ZACIETE })
    zaNozem(d, W_ZAC)
    if (t > wyl) bezPradu(d)
    else {
      panel(d, ZLE)
      d.pokaz(ALERT)
    }
    d.wlacznik(1 - k(t, wyl - 0.03, wyl + 0.03, (x) => x))
    kabel(d, 7.5 * k(t, kab, kab + 0.42, Easing.bezier(0.6, 0, 0.25, 1)))
    const c = lot(t, k3)
    const x = k(t, wyl + 0.3, kab - 0.1)
    return { kadr: c, ust: jasno({ cien: 0.36 * (1 - x), klucz: [-18, 34, -46], cienR: lerp(14, 30, x), cienCel: [lerp(SW[0], GN[0], x), 8, lerp(SW[2], GN[2], x)] }) }
  }
  B.ujecie({ od: CIECIE3, poza: p3 })
  przetnij(B, CIECIE3, p2, { x: 960, y: 930, v: 90 }, { obrot: 3, od: 0.65, g: 1 })
  B.napis('wyłącznik z tyłu', wyl - 0.2, T(3, 'wyjmij') - 0.1)
  B.napis('kabel z gniazdka', kab - 0.06, ost3 - 0.16)
  B.dz('przelacznik', wyl, 1)
  B.dz('szum', kab - 0.3, 0.4)
  B.dz('wtyczka', kab + 0.1, 0.8)

  const kO: Kl[] = [
    { t: ost3 - 0.05, az: -34, el: 26, d: 36 * Q, cel: M(XS + 0.8, 26.6, 22), fov: 28 },
    { t: ostre - 0.05, az: -12, el: 9, d: 34 * Q, cel: M(XS + 0.8, 29.3, 22), fov: 28 },
    { t: s4 + 0.1, az: -4, el: 8, d: 32.5 * Q, cel: M(XS + 0.8, 29.3, 22), fov: 28 },
  ]
  const s3w = haslo({ tx: 'OSTRE', ref: lot(ostre + 0.6, kO, { dryf: 0 }), szer: 0.52, gora: 29.0, gl: 6, maxH: 7 * Q })
  const pO = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, kO)
    tylkoPustka(d)
    bezOslony(d, 0.95)
    s3w(d, c, oknoSlowa(t, ostre + 0.24, s4 - 0.14), TUSZ, { dy: -0.4 * (1 - k(t, ostre + 0.24, ostre + 0.5, OUT)) })
    return c
  }
  const pOj: Poza = (d, t) => { const c = pO(d, t); return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) } }
  const pOz: Poza = (d, t) => { const c = pO(d, t); return { kadr: c, ust: zalane(ZOLTE, { ...cien(c), podloga: false, cien: 0.3 }) } }
  B.ujecie({ od: ost3, poza: pOj })
  obrys(B, ostre + 0.1, s4 - 0.1, 0.95)
  B.ujecie({ od: ostre - 0.02, krag: { p: OSTRZE, dl: 0.26 }, poza: pOz })
  przetnij(B, ost3, p3, { x: 960, y: 520, v: 150 }, { obrot: 5 })
  B.napis('nie dotykaj palcami', T(3, 'nie') - 0.04, s4 - 0.12, { y: 930 })
  B.dz('wysun', ost3 + 0.4, 0.5)
  B.dz('uderzenie', ostre + 0.24, 0.9)

  // ═════ 4–5. Pokrywa, etykiety, śruba, osłona do góry; alkohol na ostrzu i górnej krawędzi (jedno ujęcie) ═════
  const s5 = S(5)
  const s6 = S(6)
  const c4 = s4 - 0.02
  const pdn = T(4, 'podnieś')
  const wyj = T(4, 'wyjmij')
  const gily = T(4, 'gilotyny')
  const odk = T(4, 'odkręć')
  const zdj = T(4, 'zdejmij') + 0.08
  const alk = T(5, 'alkoholem')
  const P0 = T(5, 'przetrzyj') - 0.1
  const P1 = T(5, 'i') - 0.02 // ostrze przetarte
  const G0 = T(5, 'górną') + 0.05
  const G1 = T(5, 'tnącą') + 0.4
  const pocz = T(5, 'poczekaj')
  const PRZEJ = Easing.bezier(0.4, 0.1, 0.6, 0.9)
  const xB = (t: number) => lerp(XA + 0.3, XP - 0.35, k(t, P0, P1, PRZEJ))
  const xG = (t: number) => lerp(XP - 0.35, XA + 0.3, k(t, G0, G1, PRZEJ))
  const Y_G = GIL.tn + 0.2 // środek górnej krawędzi tnącej
  const k4: Kl[] = [
    { t: c4 - 0.05, az: 42, el: 13, d: 108 * F, cel: [1 + PW, 23.5, 0], fov: 28 },
    { t: pdn + 0.6, az: 34, el: 15, d: 94 * F, cel: [2 + PW, 25, 3], fov: 28 },
    { t: wyj + 0.1, az: 28, el: 19, d: 50 * F, cel: M(XS + 0.5, 28, 17), fov: 28 },
    { t: gily + 0.3, az: 24, el: 18, d: 36 * F, cel: M(XS, 28, 20), fov: 28 },
    { t: odk + 0.1, az: 26, el: 9, d: 19, cel: M(XS + 0.3, 29.4, 22.6), fov: 28 },
    { t: zdj - 0.05, az: 12, el: 9, d: 21, cel: M(XS, 29.4, 22.4), fov: 28 },
    { t: zdj + 0.45, az: 4, el: 12, d: 32 * F, cel: M(XS, 30.0, 22), fov: 28 },
    { t: s5 + 0.35, az: -8, el: 17, d: 25 * F, cel: M(XS - 1.4, 28.4, 21.8), fov: 28 },
    { t: P0, az: -14, el: 16, d: 16, cel: M(XL + 3.4, 28.5, 21.4), fov: 28 },
    { t: P1 - 0.05, az: 14, el: 15, d: 16, cel: M(XP - 3.4, 28.5, 21.4), fov: 28 },
    { t: G0, az: 14, el: 12, d: 16, cel: M(XP - 3.4, 28.8, 21.4), fov: 28 },
    { t: G1 - 0.05, az: -12, el: 12, d: 16, cel: M(XL + 3.4, 28.8, 21.4), fov: 28 },
    { t: s6 - 0.05, az: 2, el: 14, d: 22 * Q, cel: M(XS, 28.5, 21.6), fov: 28 },
  ]
  /** położenie i obrót śruby: wykręca się 0,9 cm, wyjeżdża do przodu i opada poza kadr (odwrotnie przy wkręcaniu) */
  const sruba = (d: Drukarka, obr: number, precz: number) => {
    d.gil.sruba.visible = precz < 0.999
    d.gil.sruba.position.set(SR[0] + 3 * precz, SR[1] + 0.8 * precz - 24 * precz * precz, 0.9 * obr + 9 * precz)
    d.gil.sruba.rotation.set(0, 0, 21 * obr + 3 * precz)
  }
  const p4: Poza = (d, t) => {
    const c = lot(t, k4)
    d.otworz(k(t, pdn - 0.05, pdn + 0.6, IO))
    const o = 0.85 * k(t, pdn + 0.5, wyj, IO)
    otwarta(d, o)
    d.barwiaca({ kat: NAW_KAT * o })
    zaNozem(d, lerp(W_ZAC, -S_TNIJ - 5, k(t, wyj + 0.1, odk, Easing.bezier(0.45, 0.1, 0.6, 0.9))))
    d.gilotynaUstaw({ oslona: k(t, zdj, zdj + 0.85, Easing.bezier(0.5, 0, 0.75, 0.6)), noz: ZACIETE })
    sruba(d, k(t, odk + 0.05, zdj - 0.35, Easing.bezier(0.3, 0, 0.7, 1)), k(t, zdj - 0.35, zdj + 0.05, IN))
    bezPradu(d)
    const wl = wlasne(d)
    const [x, x2] = [xB(t), xG(t)]
    // patyczek nadlatuje, przejeżdża po ostrzu w prawo i po górnej krawędzi z powrotem
    if (t > s5 + 0.1 && t < G1 + 0.5) {
      const nad = 9 * (1 - k(t, s5 + 0.1, alk + 0.1, OUT)) + 1.3 * (1 - k(t, P0 - 0.22, P0, IN))
      const prz = k(t, P1, G0, IO)
      const pr = k(t, P0, P0 + 0.1) * (1 - k(t, P1 - 0.1, P1)) + k(t, G0, G0 + 0.1) * (1 - k(t, G1 - 0.1, G1))
      const X = t < P1 ? x : x2
      patyk(d, X, lerp(ost0(X, ZACIETE) - 0.16, Y_G, prz) + 0.05 * Math.sin(t * 36) * pr, lerp(GIL.zn, 21.12, prz), nad + 0.5 * Math.sin(Math.PI * prz) + 11 * k(t, G1 + 0.02, G1 + 0.4, IN), 0.05 * Math.sin(t * 36) * pr)
    }
    // klej znika za patyczkiem, zostaje mokry ślad, który schnie od brzegów do środka
    naloz(H.w, wl.klej, t < P0 ? XA : x, XP, t < P1 ? 1 : 0)
    naloz(H.w, wl.klejG, XA, t < G0 ? XP : x2, t < G1 ? 1 : 0)
    const sch = k(t, pocz + 0.05, s6 - 0.35, (v) => v)
    naloz(H.w, wl.mokre, lerp(XA, XS, sch), t < P0 ? XA : t < P1 ? x : lerp(XP, XS, sch), 0.5 * (1 - k(sch, 0.75, 1)))
    naloz(H.w, wl.mokreG, t < G0 ? XP : t < G1 ? x2 : lerp(XA, XS, sch), lerp(XP, XS, sch), 0.5 * (1 - k(sch, 0.75, 1)))
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: c4, poza: p4 })
  przetnij(B, c4, pOz, { x: 960, y: 640, v: 130 }, { obrot: -5 })
  B.napis('etykiety z gilotyny', wyj - 0.04, odk - 0.12)
  B.napis('odkręć śrubę', odk - 0.02, zdj - 0.12)
  B.napis('osłona do góry', zdj - 0.02, s5 + 0.15, { y: 930 })
  B.podpis('alkohol izopropylowy', (t) => {
    const x = xB(t)
    const r = 0.62 + 1.3 * (1 - k(t, P0 - 0.22, P0, IN))
    return M(x + KIER.x * r, ost0(x, ZACIETE) - 0.16 + KIER.y * r, GIL.zn + KIER.z * r)
  }, alk + 0.05, T(5, 'ostrze') - 0.12, 430, 290)
  B.napis('ostrze', T(5, 'ostrze') - 0.06, P1 + 0.04)
  B.napis('górna krawędź tnąca', T(5, 'górną') - 0.04, pocz - 0.08)
  B.napis('poczekaj, aż wyschnie', pocz - 0.02, s6 - 0.12)
  B.dz('pokrywa', pdn + 0.1, 0.8)
  B.dz('dzwignia', pdn + 0.75, 0.6)
  B.dz('wysun', wyj + 0.3, 0.7)
  B.dz('pokretlo', odk + 0.15, 0.8)
  B.dz('pokretlo', odk + 0.5, 0.7)
  B.dz('klik', zdj - 0.34, 0.5)
  B.dz('wysun', zdj + 0.2, 0.7)
  B.dz('szum', s5 + 0.3, 0.35)
  for (const x of [0.1, 0.5]) B.dz('wysun', P0 + x, 0.35)
  for (const x of [0.1, 0.5, 0.85]) B.dz('wysun', G0 + x, 0.35)
  B.dz('powietrze', pocz + 0.3, 0.4)

  // ═════ 6–7a. Olej: cienko, nadmiar precz, bo za ostrzem są głowica i wałek; osłona i śruba wracają ═════
  const s7 = S(7)
  const OL0 = T(6, 'nałóż')
  const OL1 = T(6, 'silikonowego') + 0.3
  const nad = T(6, 'nadmiar')
  const N0 = nad + 0.12
  const N1 = T(6, 'zetrzyj') + 0.4
  const zeb = T(6, 'żeby')
  const glo = T(6, 'głowicę')
  const wal = T(6, 'wałek')
  const osl = T(7, 'osłonę') + 0.18
  const dok = T(7, 'dokręć')
  const sr7 = T(7, 'śrubę')
  const pod = T(7, 'podłącz')
  const xO = (t: number) => lerp(XP - 0.35, XA + 0.3, k(t, OL0, OL1, PRZEJ))
  const xN = (t: number) => lerp(XA + 0.3, XP - 0.35, k(t, N0, N1, PRZEJ))
  const c6 = zeb - 0.08
  const k6: Kl[] = [
    { t: s6 - 0.05, az: 26, el: 16, d: 18, cel: M(XP - 3.2, 28.5, 21.4), fov: 28 },
    { t: OL0, az: 20, el: 16, d: 15.5, cel: M(XP - 3.4, 28.4, 21.4), fov: 28 },
    { t: OL1 - 0.05, az: -12, el: 16, d: 15.5, cel: M(XL + 3.4, 28.4, 21.4), fov: 28 },
    { t: nad, az: -10, el: 14, d: 15, cel: M(XL + 3.6, 28.4, 21.4), fov: 28 },
    { t: N1, az: 10, el: 13, d: 17, cel: M(XP - 3.6, 28.6, 21.4), fov: 28 },
    { t: c6 + 0.3, az: 6, el: 13, d: 18, cel: M(XP - 4, 28.6, 21.4), fov: 28 },
    { t: s7 - 0.1, az: 2, el: 14, d: 33 * F, cel: M(XS, 30.4, 22), fov: 28 },
    { t: osl, az: 12, el: 10, d: 30 * F, cel: M(XS, 29.6, 22), fov: 28 },
    { t: dok + 0.05, az: 24, el: 8, d: 20, cel: M(XS + 0.3, 29.4, 22.6), fov: 28 },
    { t: pod, az: 30, el: 8, d: 18, cel: M(XS + 0.3, 29.5, 22.6), fov: 28 },
  ]
  const p6: Poza = (d, t) => {
    const c = lot(t, k6)
    d.otworz(1)
    otwarta(d, 0.85)
    d.barwiaca({ kat: NAW_KAT * 0.85 })
    zaNozem(d, -S_TNIJ - 5)
    d.gilotynaUstaw({ oslona: 1 - k(t, osl - 0.62, osl, Easing.bezier(0.25, 0.4, 0.6, 1)), noz: ZACIETE })
    sruba(d, 1 - k(t, dok, sr7 + 0.34, Easing.bezier(0.3, 0, 0.7, 1)), 1 - k(t, osl + 0.04, dok - 0.02, OUT))
    bezPradu(d)
    const wl = wlasne(d)
    const [x, x2] = [xO(t), xN(t)]
    // najpierw gruba warstwa, po drugim przejściu patyczka zostaje cienka
    ;(wl.mokre.material as THREE.MeshPhysicalMaterial).color.set(OLEJ)
    if (t < N0) naloz(H.w, wl.olej, x, XP, t < OL0 ? 0 : 0.95)
    else {
      naloz(H.w, wl.olej, x2, XP, t < N1 ? 0.95 : 0)
      naloz(H.w, wl.mokre, XA, t < N1 ? x2 : XP, 0.45)
    }
    // nadmiar spływa do najniższego miejsca litery V
    const kr = k(t, OL1 - 0.5, nad) * (x2 > XS ? 0 : 1)
    wl.kropla.visible = kr > 0.02
    wl.kropla.scale.set(0.3 * kr, 0.2 * kr, 0.12 * kr)
    wl.kropla.position.set(XS, -0.1, GIL.zn + 0.03)
    if (t < OL1 + 0.4) patyk(d, x, ost0(x, ZACIETE) - 0.16, GIL.zn, 8 * (1 - k(t, s6 + 0.04, OL0, OUT)) + 9 * k(t, OL1 + 0.02, OL1 + 0.36, IN))
    else if (t > nad - 0.25 && t < N1 + 0.4) patyk(d, x2, ost0(x2, ZACIETE) - 0.16 + 0.05 * Math.sin(t * 36) * k(t, N0, N0 + 0.1), GIL.zn, 9 * (1 - k(t, nad - 0.25, N0, OUT)) + 12 * k(t, N1 + 0.02, N1 + 0.36, IN))
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: s6 - 0.02, poza: p6 })
  przetnij(B, s6 - 0.02, p4, { x: 960, y: 460, v: 120 }, { obrot: 4 })
  B.napis('olej silikonowy, cienko', T(6, 'cienką') - 0.06, nad - 0.1)
  B.napis('nadmiar zetrzyj', nad - 0.04, c6 - 0.1)
  B.napis('osłona na miejsce', osl - 0.4, dok - 0.1, { y: 930 })
  B.napis('dokręć śrubę', dok - 0.02, pod - 0.2)
  B.dz('szum', s6 + 0.35, 0.3)
  for (const x of [0.05, 0.5, 0.95, 1.35]) B.dz('wysun', OL0 + x, 0.3)
  B.dz('wysun', N0 + 0.1, 0.4)
  B.dz('szum', zeb + 0.3, 0.35)
  B.dz('uderzenie', osl, 0.9)
  B.dz('pokretlo', dok + 0.1, 0.8)
  B.dz('pokretlo', sr7 + 0.04, 0.7)
  B.dz('klik', sr7 + 0.35, 0.8)

  // zaraz za ostrzem są wałek i głowica: widok z prawej, bez płyty mechanizmu
  const k6b: Kl[] = [
    { t: c6 - 0.05, az: 52, el: 32, d: 30, cel: M(6.6 + W, 28.6, 20.8), fov: 28 },
    { t: glo, az: 68, el: 19, d: 25, cel: M(8.2 + W, 28.8, 20.0), fov: 28 },
    { t: s7 + 0.1, az: 80, el: 13, d: 23, cel: M(8.8 + W, 28.8, 19.8), fov: 28 },
  ]
  const p6b: Poza = (d, t) => {
    const c = lot(t, k6b)
    d.otworz(1)
    otwarta(d, 0.85)
    d.barwiaca({ kat: NAW_KAT * 0.85 })
    d.plyty(false)
    zaNozem(d, -S_TNIJ - 5)
    bezOslony(d, ZACIETE)
    bezPradu(d)
    const wl = wlasne(d)
    ;(wl.mokre.material as THREE.MeshPhysicalMaterial).color.set(OLEJ)
    naloz(H.w, wl.mokre, XA, XP, 0.45)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: c6, doo: s7 + 0.05, poza: p6b })
  przetnij(B, c6, p6, { x: 960, y: 520, v: 120 }, { obrot: -4 })
  B.ujecie({ od: s7 - 0.02, poza: p6 })
  przetnij(B, s7 - 0.02, p6b, { x: 960, y: 480, v: 130 }, { obrot: 5 })
  B.napis('tu bez oleju', T(6, 'nie') - 0.05, s7 - 0.14)
  B.podpis('głowica', M(10.3 + W, 30.82, 19.2), glo - 0.05, s7 - 0.1, 330, -170)
  B.podpis('wałek', M(9.0 + W, WAL.y + WAL.r * 0.8, WAL.z + WAL.r * 0.6), wal - 0.05, s7 - 0.1, 330, 190)
  B.dz('dotyk', glo, 0.6)
  B.dz('dotyk', wal, 0.6)

  // ═════ 7b. Kabel do gniazdka, wyłącznik ═════
  const c7 = pod - 0.12
  const KAB = T(7, 'kabel') + 0.14
  const WLA = T(7, 'włącz') + 0.22
  const c7b = T(7, 'ostrze') - 0.12
  const k7: Kl[] = [
    { t: c7 - 0.05, az: -198, el: 12, d: 44, cel: gc, fov: 28 },
    { t: KAB + 0.04, az: -188, el: 9, d: 33, cel: gc, fov: 28 },
    { t: WLA - 0.1, az: -160, el: 8, d: 33, cel: SC, fov: 28 },
    { t: c7b + 0.2, az: -152, el: 9, d: 32, cel: [SC[0], SC[1] + 0.6, SC[2]], fov: 28 },
  ]
  const p7: Poza = (d, t) => {
    d.gilotynaUstaw({ noz: ZACIETE })
    bezPradu(d)
    if (t > WLA) panel(d, poWlaczeniu(t - WLA))
    d.wlacznik(k(t, WLA - 0.03, WLA + 0.03, (x) => x))
    kabel(d, 7.5 * (1 - k(t, c7, KAB, IN)))
    const c = lot(t, k7)
    const x = k(t, KAB, WLA - 0.1)
    return { kadr: c, ust: jasno({ cien: 0.36 * x, klucz: [-18, 34, -46], cienR: lerp(30, 14, x), cienCel: [lerp(GN[0], SW[0], x), 8, lerp(GN[2], SW[2], x)] }) }
  }
  B.ujecie({ od: c7, poza: p7 })
  przetnij(B, c7, p6, { x: 960, y: 620, v: 140 }, { obrot: -5 })
  B.napis('podłącz kabel', pod - 0.02, KAB + 0.16)
  B.napis('włącz', T(7, 'włącz') - 0.04, c7b - 0.14)
  B.dz('wtyczka', KAB, 0.9)
  B.dz('przelacznik', WLA, 1)
  B.dz('prad', WLA + 0.12, 0.35)

  // ═════ 7c. Ostrze samo zjeżdża na miejsce: osłona robi się przezroczysta, linia ostrza zielenieje, nacięcie kadru się zamyka ═════
  const s8 = S(8)
  const c8 = s8 - 0.02
  const ZJ = T(7, 'wróci') + 0.1
  const ZJ2 = ZJ + 0.5
  const nozZ = (t: number) => ZACIETE * (1 - k(t, ZJ, ZJ2, Easing.bezier(0.45, 0, 0.7, 1))) + 0.02 * drga(t, ZJ2, 12, 10)
  const kZ: Kl[] = [
    { t: c7b - 0.05, az: 24, el: 17, d: 30 * Q, cel: M(XS, 28.4, 22.2), fov: 28 },
    { t: ZJ, az: 10, el: 14, d: 22 * Q, cel: M(XS, 28.3, 22.2), fov: 28 },
    { t: s8 + 0.1, az: 4, el: 13, d: 20.5 * Q, cel: M(XS, 28.3, 22.2), fov: 28 },
  ]
  const p7c: Poza = (d, t) => {
    const c = lot(t, kZ)
    d.barwiaca({})
    zaNozem(d, -0.6)
    d.gilotynaUstaw({ noz: nozZ(t) })
    wlasne(d).szyba(lerp(1, 0.14, k(t, c7b + 0.2, c7b + 0.55)))
    const dt = t - WLA
    panel(d, poWlaczeniu(dt))
    ekranPoWlaczeniu(d, dt)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: miesz('#F6D9D6', '#D6EBDC', k(t, ZJ2 - 0.1, ZJ2 + 0.15)) }) }
  }
  B.ujecie({ od: c7b, poza: p7c })
  nacieta(B, -1, c7b, ZJ2 + 0.08, p7c, (t) => ({ ...naOstrzu(lot(t, kZ)), v: 70 }), CZERW, true)
  przetnij(B, c7b, p7, { x: 960, y: 540, v: 130 }, { obrot: 5 })
  obrys(B, c7b + 0.5, s8 - 0.06, nozZ, (t) => miesz(CZERW, ZIEL, k(t, ZJ2 - 0.12, ZJ2 + 0.06)))
  B.napis('ostrze samo wraca', T(7, 'samo') - 0.04, s8 - 0.14, { y: 930 })
  B.dz('szum', c7b + 0.35, 0.3)
  B.dz('prasa', ZJ + 0.05, 0.6)
  B.dz('klik', ZJ2, 0.9)
  B.dz('lampka', ZJ2 + 0.02, 0.6)

  // ═════ 8. Zielono na wejściu muzyki, GOTOWE, gilotyna znowu tnie; potem błąd wraca ═════
  const zni = T(8, 'zniknął')
  const got = T(8, 'gotowe')
  const s9 = S(9)
  const SL = s8 + 0.42 // wielkie słowo wchodzi, gdy stara scena odleciała
  const C8 = [got - 0.02, got + 0.48, got + 0.98]
  const AL2 = T(9, 'wraca') - 0.06
  const BL = 43.5 // zbliżenie na gilotynę, na uderzeniu muzyki
  const zgl = T(9, 'zgłoś')
  const KON = zgl - 0.1
  const k8: Kl[] = [
    { t: c8 - 0.05, az: 14, el: 7, d: 112 * F, cel: [PW, 24.5, 0], fov: 28 },
    { t: SL, az: 9, el: 6, d: 118 * F, cel: [PW, 24.5, 0], fov: 28 },
    { t: AL2, az: 0, el: 6, d: 114 * F, cel: [PW, 24.5, 0], fov: 28 },
    { t: BL - 0.55, az: -2, el: 7, d: 106 * F, cel: [PW, 24.7, 2], fov: 28 },
    { t: BL + 0.05, az: 16, el: 8, d: 30 * Q, cel: M(XS, 28.4, 21.8), fov: 28 },
    { t: zgl, az: 24, el: 9, d: 26 * Q, cel: M(XS, 28.4, 21.8), fov: 28 },
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(SL + 0.5, k8, { dryf: 0 }), szer: 0.74 })
  const szarp9 = [AL2 + 0.4, BL + 0.06, BL + 0.6]
  const p8 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k8)
    const zle = t >= AL2
    d.barwiaca({})
    let noz: number
    if (!zle) {
      noz = praca(d, t, C8, got - 0.5)
      // ostatnia etykieta przed błędem zostaje nad ostrzem
      const ost = C8[C8.length - 1] + 0.2
      if (t > ost) {
        zaNozem(d, W_ZAC * k(t, ost, AL2 - 0.1))
        noz = Math.max(noz, ZACIETE * k(t, AL2 - 0.12, AL2 - 0.04, IN))
      }
    } else {
      C8.forEach((x, i) => kawalek(d, i, t - x, [-0.35, 0.4, 0.05][i]))
      noz = zaciete(d, t, AL2, szarp9)
    }
    d.gilotynaUstaw({ noz })
    panel(d, zle ? ZLE : OK)
    d.pokaz(zle ? ALERT : GOTOWA)
    s8w(d, c, oknoSlowa(t, SL, AL2 - 0.04), '#FFFFFF', { dy: -0.9 * (1 - k(t, SL, SL + 0.26, OUT)) })
    return c
  }
  const p8z: Poza = (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } }
  const p8c: Poza = (d, t) => { const c = p8(d, t); return { kadr: c, ust: czerwono(cien(c)) } }
  B.ujecie({ od: c8, poza: p8z })
  B.ujecie({ od: AL2, krag: { p: H.EKR, dl: 0.32 }, poza: p8c })
  przetnij(B, c8, p7c, { x: 960, y: 540, v: 130 }, { obrot: 5 })
  const P9 = (): Nac => ({ x: 960, y: 860, v: 110, pol: 300 })
  nacieta(B, AL2 + 0.4, AL2 + 0.42, KON, p8c, P9, TLO)
  obrys(B, BL + 0.1, KON - 0.1, ZACIETE)
  B.napis('komunikat zniknął', zni - 0.05, s9 - 0.05, { y: 930 })
  B.napis('gilotyna do naprawy', T(9, 'wymaga') - 0.3, KON - 0.12, { y: 930 })
  B.dz('lampka', s8, 1)
  B.dz('uderzenie', SL, 0.95)
  B.dz('druk', got - 0.5, 0.3, { dl: AL2 - got + 0.4 })
  C8.forEach((c) => B.dz('ciecie', c, 0.45))
  B.dz('lampka', AL2, 0.9)
  B.dz('prasa', AL2 + 0.4, 0.8)
  B.dz('uderzenie', BL + 0.05, 0.7)
  for (const x of szarp9) B.dz('klik', x + 0.06, 0.45)

  // ═════ 9. Zgłoszenie: kadr zostaje docięty do końca ═════
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, {
    ...q,
    p: H.EKR,
    reszta: (d, t) => {
      d.barwiaca({})
      d.gilotynaUstaw({})
      const p = bieg(t, q.ad - 0.1, q.ad + 0.95, 13.5)
      d.etykiety({ posuw: p, wystaje: S_TNIJ - 0.4 + Math.min(p, 13.4), druk: 'adres', ugiecie: UG })
    },
  })
  const kon = B.U[B.U.length - 1]
  kon.krag = undefined
  kon.od = KON
  przetnij(B, KON, p8c, { x: 960, y: 860, v: 110 }, { obrot: 4, od: 0.65 })
  return q
}

export const Zt610CutterError = utworzFilm('ZT610', gilotyna)
export const Zt620CutterError = utworzFilm('ZT620', gilotyna)
