import * as THREE from 'three'
import { lin, Zbior, type Bryla, type P2, type V3 } from './skorupa-gc'
import { plotno, tekstura, walec, wygladz, zaokr } from '../zt231/model'

// Tył GC420d i GC420t z rysunków wymiarowych i instrukcji: patrząc od tyłu, od lewej włącznik (I/O), zasilanie, USB typu B,
// port równoległy (Centronics) z klamrami i port szeregowy DB-9 z nakrętkami. Bez Ethernetu. Środki w mm: x w prawo patrząc od przodu.
export const ZLACZA = {
  d: { wl: [62.7, 16.6], dc: [51.6, 16.3], usb: [37.3, 15.8], lpt: [-2.9, 17.9], com: [-52.8, 16.3] },
  t: { wl: [62.7, 16.4], dc: [51.8, 15.2], usb: [37.1, 14.4], lpt: [-2.9, 17], com: [-53.1, 15.4] },
} as const
/** płaszczyzna płyty złączy: odległość od czoła na wysokości y */
export const zrTylu = (typ: 'd' | 't', y: number) => (typ === 'd' ? 197 + ((y - 4) * 4.6) / 40 + 0.9 : 228.5 + ((y - 4.3) * 2.5) / 43.7 + 1.5)

export const tylGC = (typ: 'd' | 't', b: Bryla, B: THREE.Group, K: THREE.Group, m: { obud: THREE.Material; czarny: THREE.Material; wnet: THREE.Material }, co: ReturnType<Bryla['podstawa']>['co']) => {
  const { Z, O } = b
  const J = ZLACZA[typ]
  const zr = (y: number) => zrTylu(typ, y)
  const mat = (c: string, r: number, o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, side: THREE.DoubleSide, ...o })
  const czern = new THREE.MeshBasicMaterial({ color: '#070707', side: THREE.DoubleSide })
  const metal = mat('#C3C7CA', 0.28, { metalness: 0.9 })
  const plast = mat('#17181A', 0.45, { clearcoat: 0.2 })
  const zloto = mat('#D0A040', 0.35, { metalness: 0.8 })
  const siatka = (g: THREE.BufferGeometry, mt: THREE.Material, d: number, y: number, cien = false) => {
    const s = new THREE.Mesh(g, mt)
    s.position.z = Z(zr(y) + d)
    s.rotation.y = Math.PI
    s.castShadow = cien
    s.receiveShadow = true
    B.add(s)
    return s
  }
  type Pk = [number, number, number?]
  const obrys = (P: Pk[]) => zaokr(P.map(([x, y, r]) => [-x, y, r ?? 0] as [number, number, number]), 6).map(([x, y]) => new THREE.Vector2(x / 10, y / 10))
  const prost = (x: number, y: number, w: number, h: number, r = 0): Pk[] => [[x - w / 2, y - h / 2, r], [x + w / 2, y - h / 2, r], [x + w / 2, y + h / 2, r], [x - w / 2, y + h / 2, r]]
  const plaski = (P: Pk[], mt: THREE.Material, d: number, y: number) => siatka(new THREE.ShapeGeometry(new THREE.Shape(obrys(P))), mt, d, y)
  const ramka = (P: Pk[], W: Pk[], mt: THREE.Material, d: number, y: number, od = -0.5) => {
    const s = new THREE.Shape(obrys(P))
    if (W.length) s.holes.push(new THREE.Path(obrys(W)))
    const g = new THREE.ExtrudeGeometry(s, { depth: (d - od) / 10, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 2, curveSegments: 8 })
    return siatka(g, mt, od, y, true)
  }
  const klocek = (x: number, y: number, w: number, h: number, d0: number, d1: number, mt: THREE.Material, rodzic: THREE.Object3D = B) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w / 10, h / 10, (d1 - d0) / 10), mt)
    s.position.set(x / 10, y / 10, Z(zr(y) + (d0 + d1) / 2))
    s.receiveShadow = true
    s.castShadow = true
    rodzic.add(s)
    return s
  }

  // płyta złączy: ciemniejsze zagłębione pole w ramce obudowy
  const plyta = mat('#C2C0B8', 0.6)
  /** „d”: płaszczyzna płyty (zr na wysokości y) */
  const pD = (y: number) => 198.35 + (y - 3.6) * 0.044
  if (typ === 't') {
    const X = 69.5
    const [y0, y1] = [6.6, 29.6]
    const pole: Pk[] = [[-X, y0, 1], [X, y0, 1], [X - 2.5, y1, 7], [-X + 2.5, y1, 7]]
    plaski(pole, plyta, 0.05, 14)
    ramka([[-X - 2.2, y0 - 1.4, 1], [X + 2.2, y0 - 1.4, 1], [X, y1 + 2.4, 9], [-X, y1 + 2.4, 9]], pole, m.obud, 2.4, 14)
  } else {
    // GC420d z rysunku tyłu: ściana cokołu to jedna wygięta powierzchnia (pośrodku wystaje jak daszek, przy narożnikach schodzi do zera),
    // a wnęka na złącza jest w niej wycięta: pionowe boki, łukowa góra, wąski próg na dole. Brzeg jest ciągły dookoła.
    const XO = 70.9
    const [yd, yg] = [6.1, 47.5]
    const r = 0.5
    const H = 13.8
    const xe = lin([[3.6, 75.6], [16, 77], [29, 79.2], [43.7, 83.4], [48, 84.5]])
    const luk = (x: number) => 31.6 - 2.5 * (x / XO) ** 2
    /** ściana cokołu bez daszka: zr w punkcie (x, y) */
    const sc = (x: number, y: number) => {
      const xd = co.xd(y)
      if (x <= xd) return co.b0(y) + (co.bd(y) - co.b0(y)) * (x / xd) ** 2
      let [a, c] = [0, 1]
      for (let k = 0; k < 24; k++) { const s = (a + c) / 2; if (b.kontur({ s: 'd', t: s, zn: 1 }, y, co)[0] > x) a = s; else c = s }
      return b.kontur({ s: 'd', t: a, zn: 1 }, y, co)[1]
    }
    /** gotowa powierzchnia tyłu; na dole i na końcach schowana pod sąsiednie ściany */
    const pow = (x0: number, y: number) => {
      const x = Math.abs(x0)
      const q = y < 12 ? Math.max(x, XO + r) : x
      const e = xe(y)
      const dol = y < 3.95 ? 0.8 : y < 4.5 ? 0.35 : y < 5 ? 0.08 : 0
      return sc(q, y) + H * (1 - (q / e) ** 2) - dol - (x > e - 0.01 ? 0.12 : 0)
    }
    const V = (x: number, y: number, z: number): V3 => [x / 10, y / 10, Z(z)]
    const W = new Zbior()
    const mie = (a: number, c: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((c - a) * i) / n)
    // boki: od brzegu wnęki do narożnika, przez całą wysokość
    const yS = [3.6, 3.95, 4.5, 5, yd - r, ...mie(yd - r, luk(XO) + r, 14).slice(1), ...mie(luk(XO) + r, yg, 10).slice(1)]
    for (const zn of [-1, 1]) W.plat(yS.map((y) => mie(0, 1, 12).map((u) => { const x = XO + r + (xe(y) - XO - r) * u; return V(zn * x, y, pow(x, y)) })), zn < 0)
    // daszek nad wnęką i próg pod nią
    const xs = mie(-XO - r, XO + r, 60)
    W.plat(mie(0, 1, 12).map((u) => xs.map((x) => { const y0 = luk(Math.min(XO, Math.abs(x))) + r; const y = y0 + (yg - y0) * u; return V(x, y, pow(x, y)) })))
    W.plat([3.6, 3.95, 4.5, 5, yd - r].map((y) => xs.map((x) => V(x, y, pow(x, y)))))
    // spód progu i boków
    W.plat([0, 1].map((k) => mie(-1, 1, 60).map((u) => { const x = u * xe(3.6); return V(x, 3.62, k ? pow(x, 3.6) : 192) })))
    // brzeg wnęki: zaokrąglona krawędź i ścianka w głąb, w jednym ciągu dookoła
    const kr: [number, number, number, number][] = [
      ...mie(yd, luk(XO), 14).map((y, i, a): [number, number, number, number] => [-XO, y, -1, i === 0 ? -1 : i === a.length - 1 ? 1 : 0]),
      ...mie(-XO, XO, 60).slice(1, -1).map((x): [number, number, number, number] => [x, luk(x), 0, 1]),
      ...mie(luk(XO), yd, 14).map((y, i, a): [number, number, number, number] => [XO, y, 1, i === 0 ? 1 : i === a.length - 1 ? -1 : 0]),
      ...mie(XO, -XO, 60).slice(1).map((x, i, a): [number, number, number, number] => [x, yd, i === a.length - 1 ? -1 : 0, -1]),
    ]
    W.plat(kr.map(([x, y, dx, dy]) => {
      const zp = pow(x + dx * r, y + dy * r)
      return [V(x, y, pD(y) - 0.6), ...mie(0, Math.PI / 2, 5).map((f) => V(x + dx * r * (1 - Math.cos(f)), y + dy * r * (1 - Math.cos(f)), zp - r * (1 - Math.sin(f))))]
    }), true)
    const t = new THREE.Mesh(W.geometria(0.62), m.obud)
    t.castShadow = t.receiveShadow = true
    B.add(t)
    const N = new Zbior()
    N.plat([5, 33].map((y) => mie(-XO - 0.3, XO + 0.3, 2).map((x) => V(x, y, pD(y)))))
    const pl = new THREE.Mesh(N.geometria(0.3), plyta)
    pl.receiveShadow = true
    B.add(pl)
  }

  // ── włącznik kołyskowy
  const [wx, wy] = J.wl
  ramka(prost(wx, wy, 13, 21, 1.2), prost(wx, wy, 9.8, 16.6, 0.4), plast, 1.4, wy)
  if (typ === 'd') ramka(prost(wx, wy, 12.8, 20.8, 1.2), prost(wx, wy, 10.4, 17.2, 0.4), plast, -0.4, wy, -1.4)
  plaski(prost(wx, wy, 10, 16.8), czern, 0.12, wy)
  const kol = new THREE.Group()
  kol.position.set(wx / 10, wy / 10, Z(zr(wy) + 0.2))
  B.add(kol)
  {
    // przekrój kołyski: dwa płaskie skrzydła pod kątem
    const s = new THREE.Shape([[-0.8, -0.2], [-0.8, 0.1], [-0.76, 0.16], [0, 0.31], [0.76, 0.16], [0.8, 0.1], [0.8, -0.2]].map(([y, z]) => new THREE.Vector2(y, z)))
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.92, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 2 })
    g.translate(0, 0, -0.46)
    // kształt [y, −z], wyciągnięty wzdłuż x
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const [y, z, x] = [p.getX(i), p.getY(i), p.getZ(i)]; p.setXYZ(i, x, y, -z) }
    const q = new THREE.Mesh(wygladz(g, 0.3), mat('#1D1E20', 0.38, { clearcoat: 0.3 }))
    q.castShadow = true
    kol.add(q)
    const k = plotno(128, 256)
    const c = k.getContext('2d')!
    c.strokeStyle = '#F2F2F0'
    c.lineWidth = 13
    c.beginPath(); c.moveTo(64, 40); c.lineTo(64, 92); c.stroke()
    const zg = (dol: boolean) => {
      const kk = plotno(128, 128)
      const cc = kk.getContext('2d')!
      cc.strokeStyle = '#F2F2F0'
      cc.lineWidth = 12
      cc.beginPath()
      if (dol) cc.arc(64, 64, 30, 0, 7)
      else { cc.moveTo(64, 30); cc.lineTo(64, 98) }
      cc.stroke()
      const r = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ map: tekstura(kk), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
      const a = Math.atan2(0.15, 0.76)
      r.position.set(0, dol ? -0.4 : 0.4, -0.243)
      r.rotation.set(dol ? a : -a, Math.PI, 0, 'YXZ')
      r.rotation.set(0, 0, 0)
      const e = new THREE.Euler(dol ? -a : a, Math.PI, 0, 'XYZ')
      r.quaternion.setFromEuler(e)
      kol.add(r)
    }
    void k
    zg(false)
    zg(true)
  }
  const wlacznik = (x: number) => { kol.rotation.x = (x * 2 - 1) * -0.17 }
  wlacznik(1)

  // ── zasilanie: okrągłe gniazdo z bolcem
  {
    const [x, y] = J.dc
    ramka(prost(x, y, 11.6, 11.6, 5.7), prost(x, y, 8, 8, 4), plast, 1.2, y)
    plaski(prost(x, y, 8.2, 8.2, 4.1), czern, 0.12, y)
    const q = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 24), metal)
    q.rotation.x = Math.PI / 2
    q.position.set(x / 10, y / 10, Z(zr(y) + 0.7))
    B.add(q)
  }
  // ── USB typu B: gniazdo ze ściętymi górnymi rogami
  {
    const [x, y] = J.usb
    const uB = (w: number, h: number, s: number): Pk[] => [[x - w / 2, y - h / 2, 0.4], [x + w / 2, y - h / 2, 0.4], [x + w / 2, y + h / 2 - s, 0.3], [x + w / 2 - s, y + h / 2, 0.3], [x - w / 2 + s, y + h / 2, 0.3], [x - w / 2, y + h / 2 - s, 0.3]]
    plaski(prost(x, y, 13.4, 12.6, 0.5), czern, 0.1, y)
    ramka(uB(12, 11.2, 1.9), uB(10.6, 9.8, 1.7), metal, 1.6, y)
    plaski(uB(10.8, 10, 1.7), mat('#0B0C0D', 0.6), 0.3, y)
    klocek(x, y - 0.2, 5.6, 3.2, 0, 1.3, mat('#E4E6E6', 0.45))
    for (const [dx, dy] of [[-1.3, 1.75], [1.3, 1.75], [-1.3, -2.15], [1.3, -2.15]]) klocek(x + dx, y + dy, 1, 0.3, 0.3, 1.2, zloto)
  }
  // ── port równoległy: 36 styków, metalowa oprawa, klamry z drutu
  {
    const [x, y] = J.lpt
    const D = (w: number, h: number, sk: number, r: number): Pk[] => [[x - w / 2 + sk, y - h / 2, r], [x + w / 2 - sk, y - h / 2, r], [x + w / 2, y + h / 2, r], [x - w / 2, y + h / 2, r]]
    plaski(prost(x, y, 72, 17.4, 0.8), mat('#9EA3A6', 0.35, { metalness: 0.85 }), 0.2, y)
    ramka(D(57.4, 14.8, 1.6, 3), D(54.6, 12.2, 1.5, 2.2), metal, 6.4, y, 0)
    plaski(D(55, 12.6, 1.5, 2.2), mat('#141517', 0.6), 1, y)
    ramka(prost(x, y, 47, 4.6, 0.6), [], mat('#202225', 0.5), 5.4, y, 0.8)
    for (let i = 0; i < 18; i++) for (const s of [-1, 1]) klocek(x - 21.2 + i * 2.494, y + s * 2.42, 1.1, 0.25, 1, 5, zloto)
    for (const s of [-1, 1]) {
      // kołnierz ze śrubą i klamra
      const g = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 28)
      const n = new THREE.Mesh(g, metal)
      n.rotation.x = Math.PI / 2
      n.position.set((x + s * 33) / 10, y / 10, Z(zr(y) + 1))
      B.add(n)
      const pt = [[29.4, 7.4, 1], [30.6, 7.6, 3], [32.6, 6.8, 7.6], [33, 4.6, 8.6], [33, 0, 8.8], [33, -4.6, 8.6], [32.6, -6.8, 7.6], [30.6, -7.6, 3], [29.4, -7.4, 1]].map(([dx, dy, d]) => new THREE.Vector3((x + s * dx) / 10, (y + dy) / 10, Z(zr(y) + d)))
      const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt, false, 'centripetal'), 60, 0.075, 10), metal)
      t.castShadow = true
      B.add(t)
    }
  }
  // ── port szeregowy DB-9 (gniazdo żeńskie) z nakrętkami
  {
    const [x, y] = J.com
    const D = (w: number, h: number): Pk[] => [[x - w / 2 + 1.2, y - h / 2, 1.6], [x + w / 2 - 1.2, y - h / 2, 1.6], [x + w / 2, y + h / 2, 1.6], [x - w / 2, y + h / 2, 1.6]]
    plaski(prost(x, y, 31.2, 12.8, 1), mat('#9DA2A5', 0.35, { metalness: 0.85 }), 0.2, y)
    ramka(D(18.6, 9.9), D(16.6, 8), metal, 5.6, y, 0)
    ramka(D(16.6, 8), [], mat('#1A1B1D', 0.55), 5, y, 0.2)
    const otw = (dx: number, dy: number) => { const q = siatka(new THREE.CircleGeometry(0.062, 20), czern, 5.24, y); q.position.x = (x + dx) / 10; q.position.y = (y + dy) / 10; const r = siatka(new THREE.RingGeometry(0.06, 0.085, 20), zloto, 5.25, y); r.position.x = q.position.x; r.position.y = q.position.y }
    for (let i = 0; i < 5; i++) otw(-5.54 + i * 2.77, 1.42)
    for (let i = 0; i < 4; i++) otw(-4.155 + i * 2.77, -1.42)
    for (const zn of [-1, 1]) {
      const n = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.5, 6), metal)
      n.rotation.x = Math.PI / 2
      n.position.set((x + zn * 12.5) / 10, y / 10, Z(zr(y) + 2.7))
      n.castShadow = true
      B.add(n)
      const o = new THREE.Mesh(new THREE.CircleGeometry(0.15, 20), czern)
      o.rotation.y = Math.PI
      o.position.set((x + zn * 12.5) / 10, y / 10, Z(zr(y) + 5.23))
      B.add(o)
    }
  }
  // znaki nad złączami wytłoczone w płycie (w GC420d nie ma ich na rysunku, a daszek by je ucinał)
  if (typ === 't') {
    const S = 12
    const k = plotno(140 * S, 5 * S)
    const c = k.getContext('2d')!
    c.strokeStyle = c.fillStyle = 'rgba(70,68,62,.85)'
    c.lineWidth = 0.35 * S
    const Lx = (x: number) => (70 - x) * S
    const ym = 2.5 * S
    { const x = Lx(J.usb[0]); c.beginPath(); c.moveTo(x - 4 * S, ym); c.lineTo(x + 3.4 * S, ym); c.moveTo(x - 1.6 * S, ym); c.lineTo(x + 0.4 * S, ym - 1.5 * S); c.lineTo(x + 1.8 * S, ym - 1.5 * S); c.moveTo(x - 0.4 * S, ym); c.lineTo(x + 1.4 * S, ym + 1.5 * S); c.lineTo(x + 2.4 * S, ym + 1.5 * S); c.stroke(); c.beginPath(); c.arc(x - 4 * S, ym, 0.7 * S, 0, 7); c.fill() }
    { const x = Lx(J.com[0]); c.font = `600 ${2.6 * S}px Inter, Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('IOIOI', x, ym) }
    { const x = Lx(J.lpt[0]); c.strokeRect(x - 3 * S, ym - 0.9 * S, 6 * S, 2 * S); c.strokeRect(x - 1.8 * S, ym - 1.9 * S, 3.6 * S, 1 * S) }
    const q = siatka(new THREE.PlaneGeometry(14, 0.5), new THREE.MeshBasicMaterial({ map: tekstura(k), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 0.12, 27.4)
    q.position.y = 2.71
  }

  // ── szczelina na etykiety składane pod zawiasem
  {
    const szcz = typ === 'd' ? { x: 54, y: [84, 91.5], zr: 214 } : { x: 57, y: [86.4, 94], zr: 231 }
    const q = new THREE.Mesh(new THREE.PlaneGeometry((2 * szcz.x) / 10, (szcz.y[1] - szcz.y[0]) / 10), new THREE.MeshBasicMaterial({ color: '#191815' }))
    q.position.set(0, (szcz.y[0] + szcz.y[1]) / 20, Z(szcz.zr))
    q.rotation.y = Math.PI
    B.add(q)
  }
  void K
  void walec
  return { wlacznik }
}
export type { P2, V3 }
