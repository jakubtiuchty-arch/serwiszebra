import * as THREE from 'three'
import type { Drukarka, Obrazy } from './model'
import { ZIELONY } from './model'
import type { Panel } from './odm'
import type { Bryla, P2, V3 } from './skorupa-gc'
import { ZTR, Zbior } from './skorupa-gc'
import { plotno, tekstura, walec, wygladz, zaokr } from '../zt231/model'
import { wnetrze } from './wnetrze-gc'
import { tylGC } from './tyl-gc'

// GC420d i GC420t z zewnątrz: jasnoszara obudowa z łukową klapą, przydymione okno, szara tabliczka z logo z lewej, owalny przycisk
// wysuwu z pierścieniem stanu z prawej, zielononiebieskie zatrzaski po bokach. Proporcje z rysunków (skorupa-gc.ts), barwy ze zdjęć Zebry.

/** wycinki z logo-zebra.png: [x, y, szerokość, wysokość] w pikselach oryginału */
export const GLOWA = [71, 45, 194, 214] as const

/** przycisk: środek i promień (mm); dioda to pierścień wokół przycisku */
const PRZ = { d: { x: 66.7, zr: 44.3, r: 6.7 }, t: { x: 55.6, zr: 42.6, r: 6.1 } } as const
export const PAN: Record<'d' | 't', Panel> = {
  d: { x: [54, 79], zr: [32, 57], led: [PRZ.d.x, PRZ.d.zr, PRZ.d.r], feed: [[PRZ.d.x - 6.7, PRZ.d.x + 6.7], [PRZ.d.zr - 6.7, PRZ.d.zr + 6.7]], r: 6.7, owal: true },
  t: { x: [43, 68], zr: [30, 55], led: [PRZ.t.x, PRZ.t.zr, PRZ.t.r], feed: [[PRZ.t.x - 6.1, PRZ.t.x + 6.1], [PRZ.t.zr - 6.1, PRZ.t.zr + 6.1]], r: 6.1, owal: true },
}
/** tabliczka z logo: x od–do, wysokość dolnej i górnej krawędzi na środku (mm) */
const TAB = { d: { x: [-75.8, -46.7], y: [115.7, 121.3] }, t: { x: [-69.8, -41.6], y: [149, 158] } } as const
export { ZTR } from './skorupa-gc'
export const TEAL = '#2C8C82'

/** bardzo drobna, delikatna faktura tworzywa */
const ziarno = (() => {
  let k: HTMLCanvasElement | null = null
  return () => {
    if (k) return k
    const n = 512
    k = plotno(n, n)
    const c = k.getContext('2d')!
    const d = c.createImageData(n, n)
    let s = 41
    const R: number[] = []
    for (let i = 0; i < n * n; i++) { s = (s * 16807) % 2147483647; R.push(s / 2147483647) }
    const W = (x: number, y: number) => R[((y + n) % n) * n + ((x + n) % n)]
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const v = (W(x, y) * 2 + W(x + 1, y) + W(x, y + 1) + W(x - 1, y) + W(x, y - 1)) / 6
        const o = (y * n + x) * 4
        d.data[o] = d.data[o + 1] = d.data[o + 2] = 128 + (v - 0.5) * 120
        d.data[o + 3] = 255
      }
    c.putImageData(d, 0, 0)
    return k
  }
})()

export const zewnetrze = (D: Drukarka, b: Bryla, obrazy: Obrazy) => {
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

  // ── materiały
  const zi = new THREE.CanvasTexture(ziarno())
  zi.wrapS = zi.wrapT = THREE.RepeatWrapping
  zi.repeat.set(0.4, 0.4)
  zi.anisotropy = 8
  const jasny = (kolor: string, r = 0.56, bump = 0.35) => new THREE.MeshPhysicalMaterial({ color: kolor, roughness: r, clearcoat: 0.08, clearcoatRoughness: 0.5, bumpMap: zi, bumpScale: bump, side: THREE.DoubleSide })
  const obud = jasny('#ACACA7')
  const wnet = jasny('#A2A29D', 0.62)
  const lustro = new THREE.MeshPhysicalMaterial({ color: '#8D8B86', roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.3, side: THREE.DoubleSide })
  const czarny = new THREE.MeshStandardMaterial({ color: '#1B1C1D', roughness: 0.75, side: THREE.DoubleSide })
  const teal = new THREE.MeshPhysicalMaterial({ color: TEAL, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.3, side: THREE.DoubleSide })
  const mrok = new THREE.MeshBasicMaterial({ color: '#1A1916', side: THREE.DoubleSide })
  D.mat = { obud, lustro, czarny, zolty: teal }

  // ── korpus
  const kl = b.klapa()
  siatka(kl.K.geometria(0.62), [obud, obud], K)
  siatka(kl.W.geometria(0.7), [wnet, new THREE.MeshStandardMaterial({ color: '#3C3E41', roughness: 0.8, side: THREE.DoubleSide })], K)
  siatka(kl.szp.geometria(0), mrok, K, false)
  siatka(kl.szew.geometria(0), new THREE.MeshBasicMaterial({ color: '#66655F', side: THREE.DoubleSide }), K, false)
  const po = b.podstawa(30)
  siatka(po.B.geometria(0.6), [obud], B)
  siatka(po.W.geometria(0.6), [wnet], B)
  siatka(po.C.geometria(0.6), [obud], B)

  /** linia podziału na powierzchni: punkty z normalnymi, szerokość w mm */
  const wstazka = (P: { p: V3; n: V3 }[], szer: number, m: THREE.Material, rodzic: THREE.Object3D) => {
    const p: number[] = []
    const I: number[] = []
    P.forEach((q, i) => {
      const a = new THREE.Vector3(...P[Math.max(0, i - 1)].p)
      const c = new THREE.Vector3(...P[Math.min(P.length - 1, i + 1)].p)
      const w = c.sub(a).cross(new THREE.Vector3(...q.n)).normalize().multiplyScalar(szer / 20)
      p.push(q.p[0] - w.x, q.p[1] - w.y, q.p[2] - w.z, q.p[0] + w.x, q.p[1] + w.y, q.p[2] + w.z)
      if (i) I.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i)
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    g.setIndex(I)
    g.computeVertexNormals()
    const s = siatka(g, m, rodzic, false)
    s.receiveShadow = false
    s.renderOrder = 1
    return s
  }
  const linM = (moc: number, kol = '#3A3833') => new THREE.MeshBasicMaterial({ color: kol, transparent: true, opacity: moc, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  const odcinek = (a: P2, c: P2, n = 14): P2[] => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((c[0] - a[0]) * i) / n, a[1] + ((c[1] - a[1]) * i) / n])

  // ── klapka wylotu na czole: linia podziału, grzebień nad nią i ciemna szczelina
  {
    const W = O.wylot
    const [px0, px1] = W.panel.x
    const [py0, py1] = W.panel.y
    const P: P2[] = [...odcinek([-px1, py1], [-px0, py0]), ...odcinek([-px0, py0], [px0, py0], 30), ...odcinek([px0, py0], [px1, py1])]
    wstazka(P.map(([x, y]) => b.naCzole(x, y, 0.06)), 0.55, linM(0.8), B)
    wstazka(P.map(([x, y]) => b.naCzole(x + Math.sign(x) * (Math.abs(x) > px0 - 0.1 && y > py0 + 0.1 ? 0.5 : 0), y - (y <= py0 + 0.1 ? 0.5 : 0), 0.06)), 0.4, linM(0.45, '#FFFFFF'), B)
    // grzebień: poprzeczka z żebrami, po których ślizga się papier
    const G = new Zbior()
    const [g0, g1] = W.grz
    const X = W.x - 0.8
    const pas = (x0: number, x1: number, y1: number, h0: number, h1: number) => {
      const n = Math.max(1, Math.round((x1 - x0) / 5))
      const w: V3[][] = []
      for (let i = 0; i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n
        const q = (y: number, h: number) => { const r = b.naCzole(x, g0 + 0.01, h); return [r.p[0], y / 10, r.p[2]] as V3 }
        w.push([q(g0 - 1, h0), q(y1 - 0.7, h0), q(y1 - 0.2, h0 - 0.25), q(y1, h0 - 0.8), q(y1, h1), q(g0 - 1, h1)])
      }
      G.plat(w)
      for (const k of [0, w.length - 1]) { const v = w[k]; for (let j = 1; j + 1 < v.length; j++) G.tr(v[0], v[j], v[j + 1]) }
    }
    pas(-X, X, g1, -0.5, -4)
    for (let i = 0; i < 11; i++) { const x = -X + 7.2 + (i * (2 * X - 14.4)) / 10; pas(x - 0.45, x + 0.45, g1 + 0.9, -0.15, -4) }
    siatka(G.geometria(0.5), obud, B)
  }

  // ── okno: przydymiony łuk z pionowymi bokami
  {
    const Ok = O.okno
    const xs = Ok.x + 0.9
    const R = 2.4
    const pr = zaokr(Ok.profil.map(([a, y]) => [a, y, 1.2] as [number, number, number]), 3)
    // wysokość dolnego brzegu boku
    const dol = (zr: number) => { const T = Ok.dol; if (zr <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (zr <= T[i][0]) return T[i - 1][1] + ((T[i][1] - T[i - 1][1]) * (zr - T[i - 1][0])) / (T[i][0] - T[i - 1][0]); return T[T.length - 1][1] }
    const w: V3[][] = []
    const uv: P2[][] = []
    let L = 0
    const D2: number[] = [0]
    for (let i = 1; i < pr.length; i++) { L += Math.hypot(pr[i][0] - pr[i - 1][0], pr[i][1] - pr[i - 1][1]); D2.push(L) }
    pr.forEach(([a, y], i) => {
      const [p, q] = [pr[Math.max(0, i - 1)], pr[Math.min(pr.length - 1, i + 1)]]
      const l = Math.hypot(q[0] - p[0], q[1] - p[1])
      const [nz, ny] = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]
      const k: V3[] = []
      const u: P2[] = []
      // bok lewy, łuk krawędzi, wierzch, łuk, bok prawy
      const cz = (zn: number): { x: number; y: number; z: number }[] => {
        const c = Array.from({ length: 6 }, (_, j) => { const f = (Math.PI / 2) * (j / 5); return { x: zn * (xs - R + R * Math.cos(f)), z: a - nz * R * (1 - Math.sin(f)), y: y - ny * R * (1 - Math.sin(f)) } })
        const yb = Math.min(y - ny * R - 0.05, dol(a - nz * R) - 1.2)
        const d = Array.from({ length: 5 }, (_, j) => ({ x: zn * xs, z: a - nz * R, y: yb + (y - ny * R - yb) * (j / 5) }))
        return [...d, ...c]
      }
      const lewo = cz(-1)
      const prawo = cz(1).reverse()
      const srod = Array.from({ length: 11 }, (_, j) => ({ x: -xs + R + ((2 * (xs - R)) * (j + 1)) / 12, y, z: a }))
      for (const e of [...lewo, ...srod, ...prawo]) {
        k.push([e.x / 10, e.y / 10, Z(e.z)])
        u.push([(e.x + xs) / (2 * xs), D2[i] / L])
      }
      w.push(k)
      uv.push(u)
    })
    const G = new Zbior()
    G.plat(w, true, uv)
    // odbicie jak na zdjęciach: u góry ciemny pas, niżej jasna smuga
    const T = plotno(64, 1024)
    const c = T.getContext('2d')!
    const gr = c.createLinearGradient(0, 1024, 0, 0)
    const st: [number, string][] = typ === 'd'
      ? [[0, 'rgba(20,24,28,.86)'], [0.1, 'rgba(24,28,32,.78)'], [0.17, 'rgba(84,90,93,.76)'], [0.5, 'rgba(98,103,105,.74)'], [0.515, 'rgba(12,14,20,.92)'], [0.66, 'rgba(9,11,16,.94)'], [0.74, 'rgba(22,26,32,.88)'], [1, 'rgba(20,24,28,.86)']]
      : [[0, 'rgba(122,124,124,.92)'], [0.27, 'rgba(130,132,131,.92)'], [0.282, 'rgba(10,11,14,.97)'], [0.5, 'rgba(6,6,8,.98)'], [0.7, 'rgba(12,13,16,.96)'], [1, 'rgba(18,20,22,.94)']]
    for (const [a, k] of st) gr.addColorStop(a, k)
    c.fillStyle = gr
    c.fillRect(0, 0, 64, 1024)
    // boki bez smugi
    for (const [x0, x1] of [[0, 1.4], [62.6, 64]]) { c.clearRect(x0, 0, x1 - x0, 1024); c.fillStyle = typ === 'd' ? 'rgba(24,28,32,.84)' : 'rgba(30,31,32,.95)'; c.fillRect(x0, 0, x1 - x0, 1024) }
    const tx = tekstura(T)
    const m = new THREE.MeshPhysicalMaterial({ map: tx, transparent: true, roughness: 0.2, specularIntensity: 0.35, clearcoat: 0.35, clearcoatRoughness: 0.08, envMapIntensity: 0.3, side: THREE.DoubleSide, depthWrite: false })
    const okno = siatka(G.geometria(0.5), m, K, false)
    okno.renderOrder = 3
    // brzeg osadzenia okna w klapie
    const zO = (x: number, bokZ: number, sr: number) => sr + (bokZ - sr) * (x / b.bok(O.ye(bokZ), bokZ)) ** 2
    const [z0, z1] = [zO(xs, Ok.bok[0], Ok.srod[0]), zO(xs, Ok.bok[1], Ok.srod[1])]
    // cztery osobne listwy: naroża zostają czyste
    const ciag = (n: number, f: (u: number) => P2) => wstazka(Array.from({ length: n + 1 }, (_, i) => b.naGorze(...f(i / n), 0.004)), 0.7, linM(0.55, '#24231F'), K)
    const xr = xs - 0.6
    ciag(26, (u) => { const x = -xr + 2 * xr * u; return [x, zO(x, Ok.bok[0], Ok.srod[0]) - 0.2] })
    ciag(26, (u) => { const x = xr - 2 * xr * u; return [x, zO(x, Ok.bok[1], Ok.srod[1]) + 0.2] })
    for (const zn of [-1, 1]) ciag(40, (u) => [zn * (xs + 0.2), z0 + 0.4 + (z1 - z0 - 0.8) * u])
    // pasek klapy pod szybą (szyba zachodzi na brzeg otworu): ciemny, żeby przez szkło nie świeciła jasna kreska
    for (const zn of [-1, 1]) {
      const P = Array.from({ length: 41 }, (_, i) => b.naGorze(zn * (Ok.x + 0.35), z0 + 0.6 + ((z1 - z0 - 1.2) * i) / 40, 0.006))
      wstazka(P, 1.3, new THREE.MeshBasicMaterial({ color: '#33363A', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), K)
    }
  }

  // ── płaty na górze klapy (tabliczka, przycisk, dioda)
  /** płat w układzie [x, zr] mm: f(u, v) → punkt, h w cm */
  const lata = (f: (u: number, v: number) => P2, nu: number, nv: number, h: number) => {
    const p: number[] = []
    const n: number[] = []
    const u: number[] = []
    const I: number[] = []
    for (let i = 0; i <= nv; i++)
      for (let j = 0; j <= nu; j++) {
        const [x, zr] = f(j / nu, i / nv)
        const q = b.naGorze(x, zr, h)
        p.push(...q.p)
        n.push(...q.n)
        u.push(j / nu, i / nv)
      }
    for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) { const a = i * (nu + 1) + j; I.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1) }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2))
    g.setIndex(I)
    return g
  }
  D.naKlapie = (x0, x1, zr0, zr1, h, ns = 8) => lata((u, v) => [(x0 + (x1 - x0) * u) * 10, zr0 + (zr1 - zr0) * v], 8, ns, h)
  /** krążek i pierścień na powierzchni (promień wzdłuż powierzchni) */
  const P = PRZ[typ]
  const nN = b.naGorze(P.x, P.zr).n
  const sk = [Math.hypot(nN[1], nN[0]) > 0 ? nN[1] / Math.hypot(nN[1], nN[0]) : 1, nN[1] / Math.hypot(nN[1], nN[2])]
  const kolo = (r0: number, r1: number, h: number | ((q: number) => number), n = 64, nr = 1, dx = 0, dz = 0) => {
    const p: number[] = []
    const u: number[] = []
    const I: number[] = []
    for (let i = 0; i <= nr; i++)
      for (let j = 0; j <= n; j++) {
        const a = (j / n) * Math.PI * 2
        const r = r0 + ((r1 - r0) * i) / nr
        const q = b.naGorze(P.x + dx + r * Math.cos(a) * sk[0], P.zr + dz + r * Math.sin(a) * sk[1], typeof h === 'number' ? h : h(i / nr))
        p.push(...q.p)
        u.push(0.5 + (0.5 * r * Math.cos(a)) / r1, 0.5 + (0.5 * r * Math.sin(a)) / r1)
      }
    for (let i = 0; i < nr; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j; I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2) }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2))
    g.setIndex(I)
    g.computeVertexNormals()
    return g
  }
  {
    // płytkie wgłębienie wokół przycisku, miękki cień z lewej jak na zdjęciu
    const T = plotno(256, 256)
    const c = T.getContext('2d')!
    const gr = c.createRadialGradient(150, 128, 70, 128, 128, 126)
    gr.addColorStop(0, 'rgba(70,68,60,.5)')
    gr.addColorStop(0.55, 'rgba(90,88,80,.22)')
    gr.addColorStop(1, 'rgba(120,118,110,0)')
    c.fillStyle = gr
    c.fillRect(0, 0, 256, 256)
    const s = siatka(kolo(0, P.r + 5.2, 0.006, 64, 4, -1.6, 0.6), new THREE.MeshBasicMaterial({ map: tekstura(T), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }), K, false)
    s.renderOrder = 1
    // pierścień oprawy
    siatka(kolo(P.r + 1.05, P.r + 2.1, (q) => 0.05 * Math.sin(Math.PI * Math.min(1, q * 0.9 + 0.1)) + 0.012, 72, 5), new THREE.MeshPhysicalMaterial({ color: '#6E6C67', roughness: 0.45, side: THREE.DoubleSide }), K, false)
    // dioda: świecący pierścień między oprawą a przyciskiem
    D.diodaM = new THREE.MeshBasicMaterial({ color: '#56605A', toneMapped: false, side: THREE.DoubleSide })
    siatka(kolo(P.r + 0.02, P.r + 1.12, 0.03, 72, 1), D.diodaM, K, false)
    // przycisk: lekko wypukły
    siatka(kolo(0, P.r, (q) => 0.075 - 0.055 * q ** 5 - 0.012 * q * q, 72, 14), new THREE.MeshPhysicalMaterial({ color: '#5AA5A2', roughness: 0.36, clearcoat: 0.35, clearcoatRoughness: 0.25, side: THREE.DoubleSide }), K, false)
    const H = plotno(256, 256)
    const q = H.getContext('2d')!
    const g2 = q.createRadialGradient(128, 128, 40, 128, 128, 126)
    g2.addColorStop(0, 'rgba(255,255,255,0)')
    g2.addColorStop(0.28, 'rgba(255,255,255,.95)')
    g2.addColorStop(0.46, 'rgba(255,255,255,.5)')
    g2.addColorStop(1, 'rgba(255,255,255,0)')
    q.fillStyle = g2
    q.fillRect(0, 0, 256, 256)
    D.poswiata = new THREE.MeshBasicMaterial({ map: tekstura(H), color: ZIELONY, transparent: true, opacity: 0, blending: THREE.NormalBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
    siatka(kolo(P.r + 0.4, (P.r + 0.6) * 2, 0.06, 72, 6), D.poswiata, K, false).renderOrder = 2
  }
  // tabliczka: szara folia z głową Zebry i nazwą modelu
  {
    const T = TAB[typ]
    const xm = (T.x[0] + T.x[1]) / 2
    const zrY = (y: number) => { let [a, c] = [typ === 'd' ? 10 : 8, typ === 'd' ? 60 : 70]; for (let k = 0; k < 40; k++) { const m = (a + c) / 2; if (b.yT(xm, m) < y) a = m; else c = m } return (a + c) / 2 }
    const [z0, z1] = T.y.map(zrY)
    const wys = Math.hypot(z1 - z0, T.y[1] - T.y[0])
    const sz = T.x[1] - T.x[0]
    const PX = 30
    const k = plotno(Math.round(sz * PX), Math.round(wys * PX))
    const c = k.getContext('2d')!
    c.fillStyle = '#605E5A'
    c.beginPath()
    c.roundRect(0, 0, k.width, k.height, 0.8 * PX)
    c.fill()
    c.strokeStyle = 'rgba(60,58,54,.5)'
    c.lineWidth = 0.18 * PX
    c.beginPath()
    c.roundRect(0.1 * PX, 0.1 * PX, k.width - 0.2 * PX, k.height - 0.2 * PX, 0.7 * PX)
    c.stroke()
    const hg = wys * 0.52
    const wg = (hg * GLOWA[2]) / GLOWA[3]
    const gx = plotno(Math.round(wg * PX), Math.round(hg * PX))
    const q = gx.getContext('2d')!
    q.drawImage(obrazy.zebra, GLOWA[0], GLOWA[1], GLOWA[2], GLOWA[3], 0, 0, gx.width, gx.height)
    q.globalCompositeOperation = 'source-in'
    q.fillStyle = '#D9D9D5'
    q.fillRect(0, 0, gx.width, gx.height)
    c.drawImage(gx, 3 * PX, wys * 0.1 * PX)
    c.fillStyle = '#D4D4D0'
    const wt = wys * 0.205
    c.font = `700 ${wt * PX}px Inter, "Helvetica Neue", Arial, sans-serif`
    c.textBaseline = 'alphabetic'
    const n = `GC420${typ}`
    c.fillText(n, 3 * PX, wys * 0.89 * PX)
    const sw = c.measureText(n).width
    c.font = `600 ${wt * 0.42 * PX}px Inter, "Helvetica Neue", Arial, sans-serif`
    c.fillText('TM', 3 * PX + sw + 0.15 * PX, (wys * 0.89 - wt * 0.42) * PX)
    const m = new THREE.MeshPhysicalMaterial({ map: tekstura(k), transparent: true, roughness: 0.38, clearcoat: 0.3, clearcoatRoughness: 0.25, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide })
    siatka(lata((u, v) => [T.x[0] + sz * u, z0 + (z1 - z0) * v], 20, 16, 0.012), m, K, false).renderOrder = 1
  }

  // ── zatrzaski: okrągłe gniazdo i półkolisty klawisz
  const zatrzask = (zn: 1 | -1) => {
    const [gz, gy, gr] = ZTR[typ].gn
    const [kz, ky, ka, kb] = ZTR[typ].kl
    const T = plotno(256, 256)
    const c = T.getContext('2d')!
    // cień wgłębienia: ciemniej od przodu (z tej strony ścianka gniazda jest najgłębiej)
    const g0 = c.createLinearGradient(0, 0, 256, 0)
    g0.addColorStop(0, '#B4B2AA')
    g0.addColorStop(0.28, '#7F7D76')
    g0.addColorStop(0.44, '#4A4843')
    g0.addColorStop(0.56, '#5B5953')
    g0.addColorStop(1, '#A9A79F')
    c.fillStyle = g0
    c.fillRect(0, 0, 256, 256)
    const kr = (r0: number, r1: number, h: number) => {
      const p: number[] = []
      const u: number[] = []
      const I: number[] = []
      const n = 64
      for (const r of [r0, r1]) for (let j = 0; j <= n; j++) { const a = (j / n) * Math.PI * 2; const [z, y] = [gz + r * Math.cos(a), gy + r * Math.sin(a)]; p.push(...b.naBoku(zn, y, z, h).p); u.push(0.5 + (0.5 * r * Math.cos(a)) / gr, 0.5 + (0.5 * r * Math.sin(a)) / gr) }
      for (let j = 0; j < n; j++) I.push(j, j + n + 1, j + 1, j + 1, j + n + 1, j + n + 2)
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2))
      g.setIndex(I)
      g.computeVertexNormals()
      return g
    }
    // na zdjęciu widać tylko pionową szczelinę z klawiszem: gniazdo to miękkie wgłębienie w kolorze obudowy
    const soc = plotno(256, 256)
    const s = soc.getContext('2d')!
    const rg = s.createRadialGradient(118, 128, 6, 128, 128, 126)
    rg.addColorStop(0, 'rgba(40,38,34,.95)')
    rg.addColorStop(0.2, 'rgba(60,58,52,.7)')
    rg.addColorStop(0.55, 'rgba(110,108,100,.35)')
    rg.addColorStop(0.93, 'rgba(120,118,110,.1)')
    rg.addColorStop(0.97, 'rgba(90,88,82,.22)')
    rg.addColorStop(1, 'rgba(90,88,82,0)')
    s.fillStyle = rg
    s.fillRect(0, 0, 256, 256)
    const dysk = siatka(kr(0.001, gr, 0.08), new THREE.MeshBasicMaterial({ map: tekstura(soc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }), K, false)
    dysk.renderOrder = 1
    // klawisz: półelipsoida wysunięta z gniazda
    const g = new THREE.SphereGeometry(1, 40, 28)
    const q = b.naBoku(zn, ky, kz)
    g.scale(0.36, kb / 10, ka / 10)
    const M = new THREE.Mesh(g, teal)
    const gru = new THREE.Group()
    M.position.set(...q.p)
    M.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...q.n))
    M.castShadow = M.receiveShadow = true
    // ciemna szczelina od przodu klawisza
    const sz = siatka((() => { const e = new THREE.CircleGeometry(1, 48); e.scale(ka / 10 + 0.16, kb / 10 + 0.06, 1); e.rotateY(Math.PI / 2); return e })(), mrok, K, false)
    sz.position.set(...b.naBoku(zn, ky, kz - 1, 0.14).p)
    sz.quaternion.copy(M.quaternion)
    gru.add(M)
    K.add(gru)
    D.zatrzaski.push(gru)
    // d: linie wycięcia w klapie pod gniazdem
    if (typ === 'd') {
      const L = (a: P2, c2: P2) => wstazka(odcinek(a, c2, 10).map(([z, y]) => b.naBoku(zn, y, z, 0.05)), 0.35, linM(0.5), K)
      L([19.7, 75], [19.7, 96])
      L([41.9, 76.6], [41.9, 96])
    }
  }
  zatrzask(1)
  zatrzask(-1)

  // ── zawias: kołpaki po bokach i beczka z tyłu
  {
    const [xk, xw] = O.zaw.x
    const r = O.zaw.r
    if (typ === 't') {
      const pr = [[0, xk], [r * 0.5, xk - 0.25], [r * 0.82, xk - 1.1], [r * 0.95, xk - 2.2], [r, xk - 3.6], [r, xw - 8], [0, xw - 8]].map(([a, x]) => new THREE.Vector2(a / 10, x / 10))
      for (const zn of [1, -1]) {
        const g = wygladz(new THREE.LatheGeometry(pr, 64), 0.6)
        g.rotateZ(-Math.PI / 2)
        if (zn < 0) g.rotateY(Math.PI)
        g.translate(0, hy, hz)
        siatka(g, obud, B)
      }
      // beczka: środek należy do klapy (osłona nad szczeliną), boki do podstawy
      siatka(walec(O.zaw.rb / 10, -5.75, 5.75, hy, hz, 56, 0.04), obud, B)
      for (const zn of [-1, 1]) siatka(walec((O.zaw.rb + 0.6) / 10, Math.min(zn * 5.85, zn * 8.6), Math.max(zn * 5.85, zn * 8.6), hy, hz, 56, 0.05), obud, K)
    } else {
      for (const zn of [-1, 1]) siatka(walec(r / 10, Math.min(zn * xw, zn * xk) / 10, Math.max(zn * xw, zn * xk) / 10, hy, hz, 64, 0.18), obud, B)
      siatka(walec(O.zaw.rb / 10, -xw / 10 + 0.02, xw / 10 - 0.02, hy, hz, 64, 0.05), obud, K)
    }
  }

  // ── nóżki
  {
    const F = typ === 'd' ? { x: 65.6, zr: [47.8, 186.8] } : { x: 66.8, zr: [40.2, 219.9] }
    const g = wygladz(new THREE.LatheGeometry([[0, 0], [4.2, 0], [4.8, 0.5], [5.6, 3.8], [0, 3.8]].map(([a, y]) => new THREE.Vector2(a / 10, y / 10)), 40), 0.5)
    for (const x of [-F.x, F.x]) for (const zr of F.zr) { const s = siatka(g, czarny, B); s.position.set(x / 10, 0, Z(zr)) }
  }

  // ── tył: szczelina na etykiety składane, płyta złączy i włącznik
  const t = tylGC(typ, b, B, K, { obud, czarny, wnet }, po.co)
  D.ustawWlacznik = t.wlacznik

  D.dioda(ZIELONY, 0)
  const w = wnetrze(b, typ, K, B, D.g, { obud: wnet, czarny, zolty: teal }, false, D.wersja)
  if (w.blokada) D.ustawBlokade = w.blokada
  return w
}
