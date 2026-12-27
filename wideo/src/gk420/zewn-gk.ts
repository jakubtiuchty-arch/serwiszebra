import * as THREE from 'three'
import { plotno, tekstura, walec, wygladz, zaokr } from '../zt231/model'
import { ZIELONY, type Drukarka } from './model'
import type { Obrazy } from './model'
import type { Panel, Typ } from './odm'
import { ZNAK } from './kontury-gk'
import { Zbior, poGorze, type Bryla, type P2, type V3 } from './skorupa-gk'
import { PLYTA, tylGK } from './tyl-gk'
import { wnetrze } from './wnetrze-gk'

// Wygląd zewnętrzny GK420d i GK420t: grafitowe tworzywo, czarne błyszczące okno i pasek z logo, diodą i przyciskiem, turkusowe
// zatrzaski, zawias, wylot etykiet, cokół i tył ze złączami. Położenie elementów z rysunków wymiarowych i ze zdjęcia obu drukarek.

/** czarny pasek na klapie: x [mm od osi], zr [mm od czoła]; znak = ramka z głową Zebry, nazwa = [x, zr linii pisma, wysokość wersalików, szerokość] */
export const PAN: Record<Typ, Panel & { znak: [P2, P2]; nazwa: [number, number, number, number] }> = {
  d: { x: [-54.4, 54.4], zr: [21.8, 56], led: [25.6, 31.4, 1.35], r: 0.6, feed: [[29.8, 48.4], [30.4, 42.4]], znak: [[-48.4, -29.8], [28.6, 40.4]], nazwa: [-26.3, 28.8, 5.2, 26.4] },
  t: { x: [-55.6, 55.6], zr: [41.2, 80], led: [27.3, 53.5, 1.4], r: 0.6, feed: [[32.1, 50.6], [51.2, 64.1]], znak: [[-51.8, -31.6], [52, 65.4]], nazwa: [-28.7, 51.3, 5.2, 24.4] },
}
export const TURKUS = '#4794A8'

const ziarno = (() => {
  let k: HTMLCanvasElement | null = null
  return () => {
    if (k) return k
    k = plotno(512, 512)
    const c = k.getContext('2d')!
    const d = c.createImageData(512, 512)
    let s = 7
    const los = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    const A = Float32Array.from({ length: 512 * 512 }, los)
    const w = (x: number, y: number) => A[((y + 512) % 512) * 512 + ((x + 512) % 512)]
    for (let y = 0; y < 512; y++)
      for (let x = 0; x < 512; x++) {
        let v = 0
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) v += w(x + i, y + j) * (i || j ? 0.09 : 0.28)
        const o = (y * 512 + x) * 4
        d.data[o] = d.data[o + 1] = d.data[o + 2] = 128 + (v - 0.5) * 150
        d.data[o + 3] = 255
      }
    c.putImageData(d, 0, 0)
    return k
  }
})()

/** punkt na czole (przód i narożniki) dla x, y w mm: z rzędów krawędzi od szwu */
const naCzole = (R: V3[][], ile: number) => {
  const wRz = (r: V3[], x: number): P2 => {
    let j = 0
    while (j < ile - 1 && r[j + 1][0] < x) j++
    const u = Math.max(0, Math.min(1, (x - r[j][0]) / (r[j + 1][0] - r[j][0] || 1)))
    return [r[j][1] + (r[j + 1][1] - r[j][1]) * u, r[j][2] + (r[j + 1][2] - r[j][2]) * u]
  }
  return (x0: number, y: number): { zr: number; ny: number; nz: number } => {
    const x = Math.abs(x0)
    const P = R.map((r) => wRz(r, x))
    let i = 0
    while (i < P.length - 2 && (P[i + 1][0] - y) * (P[P.length - 1][0] - P[0][0]) < 0) i++
    const [a, b] = [P[i], P[i + 1]]
    const u = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0] || 1)))
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const zn = b[0] > a[0] ? 1 : -1
    return { zr: a[1] + (b[1] - a[1]) * u, ny: (zn * (b[1] - a[1])) / d, nz: (zn * (b[0] - a[0])) / d }
  }
}

export const zewnetrze = (D: Drukarka, b: Bryla, obrazy: Obrazy) => {
  void obrazy
  const typ = b.typ
  const { O, Z } = b
  const siatka = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], rodzic: THREE.Object3D, cien = true) => {
    const s = new THREE.Mesh(g, m)
    s.castShadow = cien
    s.receiveShadow = true
    rodzic.add(s)
    return s
  }
  const [hz, hy] = [Z(O.zaw.o[0]), O.zaw.o[1] / 10]
  const K = D.klapaW
  const B = D.baza

  // ── materiały: grafitowe tworzywo z drobną fakturą, czarne szkło, turkus
  const zi = new THREE.CanvasTexture(ziarno())
  zi.wrapS = zi.wrapT = THREE.RepeatWrapping
  zi.repeat.set(0.62, 0.62)
  zi.anisotropy = 8
  const tworzywo = (kolor: string, r: number, bump: number) => new THREE.MeshPhysicalMaterial({ color: kolor, roughness: r, clearcoat: 0.12, clearcoatRoughness: 0.5, bumpMap: zi, bumpScale: bump, side: THREE.DoubleSide })
  const obud = tworzywo('#383E45', 0.5, 0.7)
  const lustro = new THREE.MeshPhysicalMaterial({ color: '#050404', roughness: 0.07, clearcoat: 0.22, clearcoatRoughness: 0.03, specularIntensity: 0.4, side: THREE.DoubleSide })
  const czarny = new THREE.MeshStandardMaterial({ color: '#0D0E10', roughness: 0.8, side: THREE.DoubleSide })
  const turkus = new THREE.MeshPhysicalMaterial({ color: TURKUS, roughness: 0.34, clearcoat: 0.35, clearcoatRoughness: 0.2, side: THREE.DoubleSide })
  const mrok = new THREE.MeshBasicMaterial({ color: '#07080A', side: THREE.DoubleSide })

  const srK: V3 = [0, O.zaw.o[1] / 10 + 1, Z(typ === 'd' ? 110 : 130)]
  const srB: V3 = [0, 6.4, Z(typ === 'd' ? 110 : 130)]
  siatka(b.K.geometria(0.62, srK), obud, K)
  siatka(b.B.geometria(0.62, srB), obud, B)
  siatka(b.G.geometria(0.5, srK), lustro, K)

  const czK = naCzole(b.k.R, b.NF + b.NR)
  const czB = naCzole(b.p.R, b.NF + b.NR)
  /** punkt na czole uniesiony o h mm */
  const pkt = (cz: typeof czB, x: number, y: number, h = 0): V3 => { const q = cz(x, y); return [x / 10, (y + q.ny * h) / 10, Z(q.zr) + (q.nz * h) / 10] }
  /** cienka wstążka po powierzchni czoła: ciemna linia podziału */
  const linia = (cz: typeof czB, P: P2[], szer: number, m: THREE.Material, rodzic: THREE.Object3D, h = 0.06) => {
    const Q: V3[] = P.map(([x, y]) => pkt(cz, x, y, h))
    const p: number[] = []
    const I: number[] = []
    Q.forEach((q, i) => {
      const a = new THREE.Vector3(...Q[Math.max(0, i - 1)])
      const c = new THREE.Vector3(...Q[Math.min(Q.length - 1, i + 1)])
      const n = cz(P[i][0], P[i][1])
      const w = c.sub(a).cross(new THREE.Vector3(0, n.ny, n.nz)).normalize().multiplyScalar(szer / 20)
      p.push(q[0] - w.x, q[1] - w.y, q[2] - w.z, q[0] + w.x, q[1] + w.y, q[2] + w.z)
      if (i) I.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i)
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    g.setIndex(I)
    g.computeVertexNormals()
    return siatka(g, m, rodzic, false)
  }
  const linM = (moc: number) => new THREE.MeshBasicMaterial({ color: '#06070A', transparent: true, opacity: moc, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  const gesto = (P: P2[], krok = 1.2): P2[] => P.flatMap((q, i) => {
    if (!i) return [q]
    const a = P[i - 1]
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / krok))
    return Array.from({ length: n }, (_, k): P2 => [a[0] + ((q[0] - a[0]) * (k + 1)) / n, a[1] + ((q[1] - a[1]) * (k + 1)) / n])
  })

  // ── szew między klapą a podstawą: ciemna szpara dookoła (na klapie, tuż nad krawędzią)
  {
    const { s, A1 } = b.k
    const lin = new THREE.MeshBasicMaterial({ color: '#0C0E11', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    const od = s.findIndex((p) => p[0] >= (typ === 'd' ? O.szcz.x - 0.05 : 0))
    for (const zn of [1, -1]) {
      const T = new Zbior()
      const wst = (h: number): V3[] => s.slice(od).map((p, i, W) => {
        const a = A1[od + i]
        const d = Math.hypot(a[1] - p[1], a[2] - p[2], a[0] - p[0]) || 1
        const [q0, q1] = [W[Math.max(0, i - 1)], W[Math.min(W.length - 1, i + 1)]]
        const [tx, tz] = [q1[0] - q0[0], q1[2] - q0[2]]
        const l = Math.hypot(tx, tz) || 1
        const [nx, nz] = [tz / l, -tx / l] // na zewnątrz w rzucie z góry
        const u = Math.min(1, h / d)
        return b.cm([zn * (p[0] + (a[0] - p[0]) * u + nx * 0.07), p[1] + (a[1] - p[1]) * u, p[2] + (a[2] - p[2]) * u + nz * 0.07])
      })
      T.plat([wst(-0.35), wst(0.55)])
      siatka(T.geometria(0), lin, K, false)
    }
  }

  // ── cokół: ścięty z przodu, z zaokrąglonymi rogami; z tyłu wysoka płyta ze złączami
  {
    const c = O.cokol
    const T = new Zbior()
    const obrys = (y: number): V3[] => {
      const u = (y - c.yd) / (c.yg - c.yd)
      const zp = c.zd + (c.zg - c.zd) * u
      const x = c.xd + (c.xg - c.xd) * u
      const zt = PLYTA[typ](y) - 0.4
      return zaokr([[-x, zt], [-x, zp, c.r], [x, zp, c.r], [x, zt]], 10).map(([a, zr]): V3 => [a, y, zr])
    }
    const f = 1.1
    const dol = obrys(c.yd).map(([x, y, zr]): V3 => [x * (1 - f / c.xd), y - 0, zr + (zr < 100 ? f : 0)])
    const rz = [dol, obrys(c.yd + 0.35).map(([x, y, zr]): V3 => [x * (1 - 0.3 / c.xd), y, zr + (zr < 100 ? 0.3 : 0)]), obrys(c.yd + 1.1), obrys(c.yd + 3), obrys((c.yd + c.yg) / 2), obrys(c.yg), obrys(c.yg + 8)]
    T.plat(rz.map((r) => r.map(b.cm)))
    // boki cokołu za brzuchem podstawy, aż do płyty tyłu
    for (const zn of [-1, 1]) T.plat([c.yg, 40, typ === 'd' ? 70.8 : 66].map((y) => { const x = zn * (c.xd + (c.xg - c.xd) * Math.min(typ === 'd' ? 2.6 : 1.4, (y - c.yd) / (c.yg - c.yd))); return [typ === 'd' ? 120 : 150, PLYTA[typ](y) - 0.4].map((zr): V3 => b.cm([x, y, zr])) }))
    // spód
    T.plat([dol.map(b.cm), dol.map(([, y]) => b.cm([0, y, 120]))])
    siatka(T.geometria(0.6, [0, 1.6, 0]), obud, B)
    const st = typ === 'd' ? { x: 55.8, zr: [40.5, 186.5] } : { x: 64.5, zr: [48, 234] }
    for (const x of [-st.x, st.x]) for (const zr of st.zr) {
      const g = new THREE.CylinderGeometry(0.55, 0.48, 0.27, 28)
      g.translate(x / 10, 0.135, Z(zr))
      siatka(g, czarny, B)
    }
    if (typ === 't') {
      const o = siatka(new THREE.CircleGeometry(0.31, 32).scale(1, 1.62, 1), mrok, B, false)
      const u = (18 - c.yd) / (c.yg - c.yd)
      const kat = Math.atan2(c.zd - c.zg, c.yg - c.yd)
      o.position.set(0, 1.8 - 0.004, Z(c.zd + (c.zg - c.zd) * u) + 0.012)
      o.rotation.x = kat
      const w = siatka(new THREE.CircleGeometry(0.24, 28).scale(1, 1.3, 1), tworzywo('#2C3037', 0.6, 0.5), B, false)
      w.position.set(0.05, 1.76, o.position.z + 0.008)
      w.rotation.x = kat
    }
  }

  // ── zawias: d dwie beczki z tyłu, t krążki po bokach i wałek między nimi
  {
    const [x0, x1] = O.zaw.x
    const r = O.zaw.r / 10
    for (const zn of [1, -1]) {
      if (typ === 'd') siatka(walec(r, (zn > 0 ? x0 : -x1) / 10, (zn > 0 ? x1 : -x0) / 10, hy, hz, 64, 0.1), obud, B)
      else {
        const pr = [[0, x1 - 0.2], [r * 6, x1], [r * 9, x1 - 0.5], [r * 10 - 1.4, x1 - 1.3], [r * 10 - 0.5, x1 - 2.2], [r * 10, x1 - 3.4], [r * 10, x0], [0, x0]].map(([a, x]) => new THREE.Vector2(a / 10, x / 10))
        const g = wygladz(new THREE.LatheGeometry(pr, 64), 0.6)
        g.rotateZ(-Math.PI / 2)
        if (zn < 0) g.rotateY(Math.PI)
        g.translate(0, hy, hz)
        siatka(g, obud, B)
      }
    }
    if (typ === 't') siatka(walec(0.98, -8.84, 8.84, hy, hz, 48, 0.05), obud, B)
    else siatka(walec(1.09, -5.72, 5.72, hy, hz, 48, 0.05), obud, K)
    // tył klapy pod oknem
    const pr: P2[] = typ === 'd' ? [[203.6, 109], [204.4, 108.3], [206, 103.8], [207.5, 99], [208.8, 94.8], [208.4, 94.2], [200, 93.6]] : [[246, 128], [250, 127], [251.2, 124.2], [252.1, 121.6], [253.7, 116.6], [253.4, 116], [250.5, 112.5], [244, 112.4]]
    const xk = typ === 'd' ? 71.8 : 87.6
    const T = new Zbior()
    const X = [-xk, -xk + 0.5, -xk / 2, 0, xk / 2, xk - 0.5, xk]
    T.plat(pr.map(([zr, y]) => X.map((x, i): V3 => [x / 10, (y + (typ === 't' ? 2.1 * (1 - (x / xk) ** 2) - 1 : 0)) / 10, Z(zr - (i % 6 ? 0 : 0.5))])))
    for (const i of [0, 6]) T.plat([pr.map(([zr, y]): V3 => [X[i] / 10, y / 10, Z(zr - 0.5)]), pr.map(([zr, y]): V3 => [X[i] / 10, y / 10, Z(Math.min(zr, typ === 'd' ? 196 : 240))])])
    siatka(T.geometria(0.6, [0, 10, 0]), obud, K)
    if (typ === 't') for (const zn of [-1, 1]) {
      // rogi podstawy pod zawiasem
      const pd: P2[] = [[246, 92.4], [250.8, 91.9], [254.1, 88], [252.4, 78], [250.6, 73.8], [248.9, 70.5], [246.6, 66.6]]
      const Q = new Zbior()
      const xs = [57.6, 58.2, 72, 86.8, 87.6]
      Q.plat(pd.map(([zr, y]) => xs.map((x, i): V3 => [(zn * x) / 10, y / 10, Z(zr - (i % 4 ? 0 : 0.6))])))
      for (const i of [0, 4]) Q.plat([pd.map(([zr, y]): V3 => [(zn * xs[i]) / 10, y / 10, Z(zr - 0.6)]), pd.map(([, y]): V3 => [(zn * xs[i]) / 10, y / 10, Z(238)])])
      siatka(Q.geometria(0.6, [zn * 7, 8, 0]), obud, B)
    }
  }

  // ── wylot etykiet
  {
    // cień w szczelinie: ciemna ścianka tuż za krawędzią klapy (odchyla się razem z nią, etykieta wychodzi przez nią z mroku)
    const { x, y } = O.szcz
    const T = new Zbior()
    const q = pkt(czK, 0, y[1])
    const zp = q[2] - (typ === 'd' ? 0.16 : 0.12)
    const yd = typ === 'd' ? 7.12 : 7.42
    T.plat([[-x / 10, x / 10].map((a): V3 => [a, q[1] + 0.05, zp]), [-x / 10, x / 10].map((a): V3 => [a, yd, zp - 0.04])])
    siatka(T.geometria(0), mrok, K, false)
  }
  if (typ === 'd') {
    // zaokrąglone górne rogi wycięcia w klapie
    const { x, y: [y0, y1] } = O.szcz
    for (const zn of [-1, 1]) {
      const L = Array.from({ length: 9 }, (_, i) => (i / 8) * (Math.PI / 2))
      const T = new Zbior()
      const luk = L.map((a): V3 => pkt(czK, zn * (x - 3 + 3 * Math.sin(a)), y1 - 3 + 3 * Math.cos(a)))
      const rog = L.map((): V3 => pkt(czK, zn * x, y1))
      T.plat([luk, rog])
      T.plat([luk, luk.map(([a, c, z]): V3 => [a, c, z - 0.4])])
      siatka(T.geometria(0.5), obud, K)
    }
    {
      // spód wycięcia w klapie i jego boki: grubość ścianki
      const T = new Zbior()
      const q = pkt(czK, 0, y1)
      T.plat([[-x / 10, x / 10].map((a): V3 => [a, q[1], q[2]]), [-x / 10, x / 10].map((a): V3 => [a, q[1], q[2] - 0.5])])
      siatka(T.geometria(0.5), obud, K)
    }
    // drzwiczki: pochyły brzeg odrywania z żeberkami i szpary po bokach
    const T = new Zbior()
    const X = [-x + 0.4, -28, 0, 28, x - 0.4]
    const profil: P2[] = [[czB(0, y0).zr, y0], [czB(0, y0).zr + 0.9, y0 + 0.75], [2.6, y0 + 1.2], [7.5, y0 + 1.4], [7.5, y0 - 4]]
    T.plat(profil.map(([zr, y]) => X.map((a): V3 => [a / 10, y / 10, Z(zr)])))
    siatka(T.geometria(0.5), obud, B)
    for (let i = -4; i <= 4; i++) {
      const g = new Zbior()
      const gr = 0.65
      const rz: [number, number, number][] = [[70.9, 0.75, 1], [69.8, 0.8, 1], [66, 0.62, 1], [63, 0.35, 0.8], [61.4, 0, 0.5]]
      const W = rz.map(([y, h, s]) => [-gr * s, -gr * 0.4 * s, gr * 0.4 * s, gr * s].map((dx, k): V3 => pkt(czB, i * 12.7 + dx, y, k % 3 ? h : -0.05)))
      g.plat([W[0].map(([a, c, z]): V3 => [a, c + 0.02, z - 0.25]), ...W])
      siatka(g.geometria(0.9), obud, B)
    }
    for (const zn of [-1, 1]) linia(czB, gesto([[zn * x, 73.05], [zn * x, 24.3]]), 0.55, linM(0.9), B)
  } else {
    const { x, y: [y0] } = O.szcz
    // lekko wystająca płytka pod szczeliną z ząbkowaną krawędzią odrywania
    const T = new Zbior()
    const xs = [57.2, 56.6, 56]
    const wys: [number, number, number][] = [[58.2, 0, 0], [58.7, 0.75, 1], [66, 0.85, 1], [72.4, 0.9, 1], [73.3, 0.5, 1]]
    const kol = [-xs[0], -xs[1], -40, -20, 0, 20, 40, xs[1], xs[0]]
    T.plat([...wys.map(([y, h]) => kol.map((a, i): V3 => pkt(czB, a, y, i === 0 || i === kol.length - 1 ? 0 : h))), kol.map((a): V3 => [a / 10, 7.36, pkt(czB, a, 73.3)[2] - 0.5])])
    siatka(T.geometria(0.6), obud, B)
    // szpara wokół wkładki z wylotem
    const L: P2[] = [[70.7, 78.2], [70.7, 44], ...Array.from({ length: 9 }, (_, i): P2 => { const a = ((i + 1) / 9) * (Math.PI / 2); return [58.7 + 12 * Math.cos(a), 42 - 12 * Math.sin(a)] }), [0, 30]]
    for (const zn of [-1, 1]) linia(czB, gesto(L).map(([a, y]): P2 => [zn * a, y]), 0.6, linM(0.72), B)
    void x
    void y0
  }

  // ── zatrzaski: turkusowe guziki w okrągłym (d) albo owalnym (t) zagłębieniu
  const bokK = (y: number, zr: number): number => {
    // szerokość ściany bocznej klapy: między szwem a krawędzią A1
    const { s, A1 } = b.k
    let j = b.NF + b.NR
    while (j < s.length - 2 && (A1[j + 1][2] + s[j + 1][2]) / 2 < zr) j++
    const u = Math.max(-0.4, Math.min(1, (y - s[j][1]) / (A1[j][1] - s[j][1])))
    return s[j][0] + (A1[j][0] - s[j][0]) * u + 2 * Math.max(0, u) * (1 - Math.max(0, u))
  }
  const zatrzask = (zn: 1 | -1) => {
    const gr = new THREE.Group()
    const naBok = (P: P2[], h: number): V3[] => P.map(([zr, y]) => [(zn * (bokK(y, zr) + h)) / 10, y / 10, Z(zr)])
    const kolo = (c: P2, r: number, n = 56): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * 2 * Math.PI; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)] })
    const mrokP = mrok.clone()
    mrokP.polygonOffset = true
    mrokP.polygonOffsetFactor = mrokP.polygonOffsetUnits = -3
    if (typ === 'd') {
      const c: P2 = [43, 74.9]
      // zagłębienie dzieli szew: górna część na klapie, dolna w podstawie
      const szew = (zr: number) => 73.45 + 0.0473 * zr
      const gora = (P: P2[]): P2[] => P.map(([zr, y]) => [zr, Math.max(y, szew(zr))])
      const dol = (P: P2[]): P2[] => P.map(([zr, y]) => [zr, Math.min(y, szew(zr) - 0.5)])
      const ciemny = tworzywo('#2A2F35', 0.6, 0.5)
      ciemny.polygonOffset = true
      ciemny.polygonOffsetFactor = ciemny.polygonOffsetUnits = -2
      for (const [cz, rodz] of [[gora, K], [dol, B]] as [(P: P2[]) => P2[], THREE.Group][]) {
        const T = new Zbior()
        T.plat([naBok(cz(kolo(c, 12.7)), 0), naBok(cz(kolo(c, 12.3)), 0.3), naBok(cz(kolo(c, 11.7)), 0.32), naBok(cz(kolo(c, 10.9)), 0.08)])
        siatka(T.geometria(0.7), obud, rodz)
        const W = new Zbior()
        W.plat([naBok(cz(kolo(c, 10.9)), 0.08), naBok(cz(kolo(c, 9.2)), 0.07)])
        siatka(W.geometria(0), ciemny, rodz, false)
        const M = new Zbior()
        M.plat([9.4, 8.2, 6.8, 5.1, 3.4, 1.7, 0.01].map((r) => naBok(cz(kolo(c, r)), 0.1)))
        siatka(M.geometria(0), mrokP, rodz, false)
      }
      // guzik: kopułka ścięta od przodu płaską ścianką pod palec
      const G = new Zbior()
      const R0 = 8.7
      const wiersz = (f: number) => kolo([43.5, 74.7], R0 * f, 60)
      const wys = (P: P2, f: number): number => {
        const kop = 4.9 * Math.sqrt(Math.max(0, 1 - (f * 0.985) ** 2))
        const przod = 0.9 + (P[0] - 35.2) * 0.52
        return Math.min(kop, Math.max(0.2, przod))
      }
      G.plat([1, 0.985, 0.95, 0.9, 0.82, 0.72, 0.6, 0.47, 0.33, 0.18, 0.001].map((f) => wiersz(f).map((P): V3 => { const q = naBok([P], wys(P, f))[0]; return q })))
      gr.add(new THREE.Mesh(G.geometria(0.5), turkus))
    } else {
      const jajo = (d: number, n = 64): P2[] => {
        const [cx, cy, rx, ry] = [41.05, 100.65, 11.45 - d, 11.95 - d]
        return Array.from({ length: n + 1 }, (_, i) => {
          const a = (i / n) * 2 * Math.PI
          const e = 2 / 2.7
          const [q, w] = [Math.cos(a), Math.sin(a)]
          return [cx + Math.sign(q) * Math.abs(q) ** e * rx * (q < 0 ? 1 - 0.12 * Math.abs(w) : 1), cy + Math.sign(w) * Math.abs(w) ** e * ry]
        })
      }
      const T = new Zbior()
      T.plat([naBok(jajo(-0.2), -0.3), naBok(jajo(0), 0.3), naBok(jajo(0.9), 0.28), naBok(jajo(2.4), 0.34)])
      siatka(T.geometria(0.5), tworzywo('#3A3F47', 0.5, 0.5), K, false)
      const M = new Zbior()
      M.plat([2.3, 3.8, 5.3, 6.8, 8.3, 9.8, 11.4].map((r) => naBok(jajo(r), 0.42)))
      siatka(M.geometria(0), mrokP, K, false)
      // półksiężyc guzika: grzbiet z tyłu, gładki spad do przodu
      const G = new Zbior()
      const rz: V3[][] = []
      for (let i = 0; i <= 22; i++) {
        const v = -Math.cos((i / 22) * Math.PI)
        const y = 101.6 + 8.2 * v
        const sz = Math.sqrt(Math.max(0, 1 - v * v))
        const zt = 44.4 - 1.8 * v * v - 1.6 * v
        const zp = zt - 11.6 * sz ** 0.8 - 0.05
        rz.push(Array.from({ length: 17 }, (_, j): V3 => {
          const u = j / 16
          const zr = zp + (zt - zp) * u
          const h = 4.4 * sz ** 0.7 * Math.sin(Math.min(1, u * 1.18) * (Math.PI / 2)) * (u > 0.86 ? Math.sqrt(Math.max(0, 1 - ((u - 0.86) / 0.14) ** 2)) : 1)
          return naBok([[zr, y]], 0.3 + h)[0]
        }))
      }
      G.plat(rz)
      gr.add(new THREE.Mesh(G.geometria(0.9), turkus))
    }
    gr.children.forEach((c) => { c.castShadow = c.receiveShadow = true })
    K.add(gr)
    D.zatrzaski.push(gr)
  }
  zatrzask(1)
  zatrzask(-1)

  // ── panel: czarny pasek na górze klapy, dochodzi pod krawędź okna
  const top = poGorze(b)
  const lata = (x0: number, x1: number, s0: number, s1: number, h: number, ns = 24) => {
    const p: number[] = []
    const u: number[] = []
    const I: number[] = []
    const nx = 12
    for (let i = 0; i <= ns; i++)
      for (let j = 0; j <= nx; j++) {
        const q = top.s(s0 + ((s1 - s0) * i) / ns)
        const x = x0 + ((x1 - x0) * j) / nx
        p.push(x, q.p[1] + (b.kor(x * 10) - b.kor(0)) / 10 + q.n[1] * h, q.p[0] + q.n[0] * h)
        u.push(j / nx, i / ns)
      }
    const n1 = nx + 1
    for (let i = 0; i < ns; i++) for (let j = 0; j < nx; j++) { const a = i * n1 + j; I.push(a, a + 1, a + n1, a + 1, a + n1 + 1, a + n1) }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2))
    g.setIndex(I)
    g.computeVertexNormals()
    return g
  }
  D.naKlapie = (x0, x1, zr0, zr1, h, ns = 8) => lata(x0, x1, top.sZr(zr0), top.sZr(zr1), h, ns)
  D.mat = { obud, lustro, czarny, zolty: turkus }
  const P = PAN[typ]
  {
    const [x0, x1] = P.x.map((v) => v / 10)
    const [s0, s1] = P.zr.map((v) => top.sZr(v))
    const DP = 200
    const k = plotno(Math.round((x1 - x0) * DP), Math.round((s1 - s0) * DP))
    const c = k.getContext('2d')!
    c.scale(DP, DP)
    const X = (x: number) => x / 10 - x0
    const Y = (zr: number) => s1 - top.sZr(zr)
    const [w, h] = [x1 - x0, s1 - s0]
    // pasek: proste boki, u dołu rogi zaokrąglone promieniem 9 mm
    c.fillStyle = '#0D0A0A'
    c.beginPath()
    c.moveTo(0.01, 0)
    c.lineTo(w - 0.01, 0)
    c.lineTo(w - 0.01, h - 1.05)
    c.bezierCurveTo(w - 0.01, h - 0.42, w - 0.5, h - 0.01, w - 1.25, h - 0.01)
    c.lineTo(1.25, h - 0.01)
    c.bezierCurveTo(0.5, h - 0.01, 0.01, h - 0.42, 0.01, h - 1.05)
    c.closePath()
    c.fill()
    const bialy = '#E6E3E0'
    // głowa Zebry w ramce: rysunek jest w czarnym polu jako dziury, więc jasne tło minus ścieżka
    {
      const [[a0, a1], [z0, z1]] = P.znak
      const S = 1.5
      const q0 = plotno(738 * S, 520 * S)
      const q = q0.getContext('2d')!
      q.scale(S, S)
      q.fillStyle = bialy
      q.beginPath()
      q.roundRect(8, 8, 720, 502, 30)
      q.fill()
      q.globalCompositeOperation = 'destination-out'
      q.fill(new Path2D(ZNAK), 'evenodd')
      q.globalCompositeOperation = 'source-over'
      q.strokeStyle = bialy
      q.lineWidth = 11
      q.strokeRect(8, 8, 722, 504)
      c.drawImage(q0, X(a0), Y(z1), (a1 - a0) / 10, Y(z0) - Y(z1))
    }
    // nazwa modelu
    c.save()
    c.fillStyle = bialy
    const [nx, nz, nw, ns] = P.nazwa
    c.translate(X(nx), Y(nz))
    const kr = (nw / 10 / 0.727) * 1.0
    c.font = `300 ${kr}px InterHC, Inter, Arial, sans-serif`
    const sz = c.measureText(`GK420${typ}`).width
    c.scale(ns / 10 / sz, 1)
    c.fillText(`GK420${typ}`, 0, 0)
    c.font = `400 ${kr * 0.46}px InterHC, Inter, Arial, sans-serif`
    c.fillText('™', sz + 0.05, -kr * 0.4)
    c.restore()
    // przycisk wysuwu: turkusowa ramka, falka papieru, strzałka i dwie kropki
    {
      const [[f0, f1], [z0, z1]] = P.feed
      const [fx, fy, fw, fh] = [X(f0), Y(z1), (f1 - f0) / 10, Y(z0) - Y(z1)]
      c.strokeStyle = '#17837F'
      c.fillStyle = '#17837F'
      c.lineWidth = 0.05
      c.beginPath()
      c.roundRect(fx + 0.025, fy + 0.025, fw - 0.05, fh - 0.05, 0.05)
      c.stroke()
      const [cx, cy] = [fx + fw / 2, fy + fh / 2]
      const u = fw / 1.78
      c.lineWidth = 0.062 * u
      c.lineCap = 'round'
      c.lineJoin = 'round'
      c.beginPath()
      c.moveTo(cx - 0.52 * u, cy - 0.17 * u)
      c.bezierCurveTo(cx - 0.42 * u, cy - 0.3 * u, cx - 0.26 * u, cy - 0.24 * u, cx - 0.26 * u, cy - 0.08 * u)
      c.bezierCurveTo(cx - 0.26 * u, cy + 0.1 * u, cx - 0.22 * u, cy + 0.2 * u, cx - 0.08 * u, cy + 0.14 * u)
      c.bezierCurveTo(cx + 0.02 * u, cy + 0.09 * u, cx + 0.06 * u, cy + 0.02 * u, cx + 0.4 * u, cy)
      c.stroke()
      c.beginPath()
      c.moveTo(cx + 0.38 * u, cy - 0.1 * u)
      c.lineTo(cx + 0.56 * u, cy)
      c.lineTo(cx + 0.38 * u, cy + 0.1 * u)
      c.fill()
      for (const dy of [-0.22, 0.22]) {
        c.beginPath()
        c.arc(cx + 0.22 * u, cy + dy * u, 0.075 * u, 0, 7)
        c.fill()
      }
    }
    const m = new THREE.MeshPhysicalMaterial({ map: tekstura(k), transparent: true, alphaTest: 0.02, roughness: 0.4, specularIntensity: 0.13, clearcoat: 0.03, clearcoatRoughness: 0.2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    siatka(lata(x0, x1, s0, s1, 0.02, 32), m, K, false)
    // dioda
    const kl = plotno(128, 128)
    const e = kl.getContext('2d')!
    const gr = e.createRadialGradient(64, 64, 8, 64, 64, 60)
    gr.addColorStop(0, 'rgba(255,255,255,1)')
    gr.addColorStop(0.62, 'rgba(235,235,235,1)')
    gr.addColorStop(0.92, 'rgba(215,215,215,1)')
    gr.addColorStop(1, 'rgba(170,170,170,0)')
    e.fillStyle = gr
    e.fillRect(0, 0, 128, 128)
    D.diodaM = new THREE.MeshBasicMaterial({ map: tekstura(kl), transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, depthWrite: false })
    const [lx, lz, lr] = P.led
    const sl = top.sZr(lz)
    siatka(lata((lx - lr) / 10, (lx + lr) / 10, sl - lr / 10, sl + lr / 10, 0.035, 6), D.diodaM, K, false).renderOrder = 3
    const po = plotno(128, 128)
    const pc = po.getContext('2d')!
    const pg = pc.createRadialGradient(64, 64, 6, 64, 64, 64)
    pg.addColorStop(0, 'rgba(255,255,255,.75)')
    pg.addColorStop(0.3, 'rgba(255,255,255,.25)')
    pg.addColorStop(1, 'rgba(255,255,255,0)')
    pc.fillStyle = pg
    pc.fillRect(0, 0, 128, 128)
    D.poswiata = new THREE.MeshBasicMaterial({ map: tekstura(po), transparent: true, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })
    const rp = lr * 4
    siatka(lata((lx - rp) / 10, (lx + rp) / 10, sl - rp / 10, sl + rp / 10, 0.03, 8), D.poswiata, K, false).renderOrder = 2
  }

  // ── tył: płyta ze złączami i włącznikiem
  const t = tylGK(typ, Z, B, { obud, czarny })
  D.ustawWlacznik = t.wlacznik

  D.dioda(ZIELONY, 0)
  return wnetrze(b, typ, K, B, D.g, { obud, czarny, zolty: turkus, lustro }, D.wersja)
}
