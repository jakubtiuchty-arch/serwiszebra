import * as THREE from 'three'
import { plotno, tekstura, zaokr } from '../zt231/model'
import { Zbior, type P2, type V3 } from './skorupa-gk'

// Tył GK420d i GK420t w odmianie z kartą sieciową (rysunki „with Ethernet” z instrukcji): od lewej, patrząc z tyłu, RS-232, USB typu
// B, Ethernet, zasilanie i włącznik. Środki złączy w mm: x w prawo patrząc od PRZODU, y nad blatem.
export const ZLACZA = {
  d: { com: [50.8, 17.2], usb: [26.5, 16], lan: [9.5, 17.5], zas: [-44.4, 16.8], wlacznik: [-58.1, 22.3] },
  t: { com: [51.5, 18.2], usb: [27.1, 17.7], lan: [9.5, 18.2], zas: [-44.5, 18.2], wlacznik: [-58.5, 24.2] },
} as const
/** płaszczyzna tyłu: zr (mm) na wysokości y */
export const PLYTA = {
  d: (y: number) => 196 + ((y - 2.6) / 68.6) * 3.8,
  t: (y: number) => 243.5 + ((y - 4) / 67) * 3.4,
}

export const tylGK = (typ: 'd' | 't', Z: (zr: number) => number, B: THREE.Group, m: { obud: THREE.Material; czarny: THREE.Material }) => {
  const zr = PLYTA[typ]
  const kat = Math.atan2(typ === 'd' ? 3.8 / 68.6 : 3.4 / 67, 1)
  const mat = (c: string, r: number, o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, side: THREE.DoubleSide, ...o })
  const czern = new THREE.MeshBasicMaterial({ color: '#050607', side: THREE.DoubleSide })
  const metal = mat('#C3C7CA', 0.28, { metalness: 0.9 })
  const bialy = mat('#E4E6E6', 0.45)
  const zloto = mat('#D0A040', 0.35, { metalness: 0.8 })
  const plast = mat('#141619', 0.42, { clearcoat: 0.25, clearcoatRoughness: 0.4 })
  // grupa w płaszczyźnie tyłu: lokalne x w lewo patrząc od przodu (czyli w prawo od tyłu), y w górę, z od drukarki
  const T = new THREE.Group()
  T.position.set(0, 0, Z(zr(0)))
  T.rotation.order = 'YXZ'
  T.rotation.set(kat, Math.PI, 0)
  B.add(T)
  const c1 = Math.cos(kat)
  const siatka = (g: THREE.BufferGeometry, mt: THREE.Material, d: number, cien = false) => {
    const s = new THREE.Mesh(g, mt)
    s.position.z = d / 10
    s.castShadow = cien
    s.receiveShadow = true
    T.add(s)
    return s
  }
  type O = [number, number, number?][]
  const obrys = (P: O) => zaokr(P.map(([x, y, r]) => [-x, y / c1, r ?? 0] as [number, number, number]), 5).map(([x, y]) => new THREE.Vector2(x / 10, y / 10))
  const prost = (x: number, y: number, w: number, h: number, r = 0): O => [[x - w / 2, y - h / 2, r], [x + w / 2, y - h / 2, r], [x + w / 2, y + h / 2, r], [x - w / 2, y + h / 2, r]]
  const plaski = (P: O, mt: THREE.Material, d: number) => siatka(new THREE.ShapeGeometry(new THREE.Shape(obrys(P)), 8), mt, d)
  const wyc = (P: O, dz: O[], mt: THREE.Material, d0: number, d1: number, f = 0.2) => {
    const s = new THREE.Shape(obrys(P))
    for (const w of dz) s.holes.push(new THREE.Path(obrys(w)))
    return siatka(new THREE.ExtrudeGeometry(s, { depth: (d1 - d0 - 2 * f) / 10, bevelEnabled: true, bevelThickness: f / 10, bevelSize: f / 10, bevelOffset: -f / 10, bevelSegments: 2, curveSegments: 8 }), mt, d0 + f, true)
  }
  const klocek = (x: number, y: number, w: number, h: number, d0: number, d1: number, mt: THREE.Material, r: THREE.Object3D = T) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w / 10, h / 10, (d1 - d0) / 10), mt)
    s.position.set(-x / 10, y / c1 / 10, (d0 + d1) / 20)
    s.receiveShadow = true
    r.add(s)
    return s
  }

  const { com, usb, lan, zas, wlacznik } = ZLACZA[typ]
  // ── korpus: płyta z rysunku, w wersji t z wycięciem pod szczeliną na papier składany
  const dziury: O[] = [prost(usb[0], usb[1], 13, 11.6, 0.4), prost(lan[0], lan[1], 16.4, 14, 0.4), prost(zas[0], zas[1], 11.4, 12.6, 0.4), prost(wlacznik[0], wlacznik[1], 14.4, 20.6, 0.6)]
  if (typ === 'd') {
    wyc([[-70.4, 2.7, 1.5], [70.4, 2.7, 1.5], [72.4, 71, 1], [-72.4, 71, 1]], dziury, m.obud, -6, 0, 0.4)
    // lej szczeliny na papier składany: wystająca półka
    const G = new Zbior()
    const X = [-55.2, -54.6, 0, 54.6, 55.2]
    const pr: P2[] = [[197.6, 32], [198.6, 41], [203.4, 45.7], [206.6, 56], [208.6, 66.2], [208.6, 67.9], [206.6, 68.4], [196, 67.4]]
    G.plat(pr.map(([z, y]) => X.map((x): V3 => [x / 10, y / 10, Z(z)])))
    for (const x of [-55.2, 55.2]) G.plat([pr.map(([z, y]): V3 => [x / 10, y / 10, Z(z)]), pr.map(([, y]): V3 => [x / 10, y / 10, Z(192)])])
    const s = new THREE.Mesh(G.geometria(0.6, [0, 5.4, Z(190)]), m.obud)
    s.castShadow = s.receiveShadow = true
    B.add(s)
    const cz = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 0.9), czern)
    cz.position.set(0, 7.2, Z(200.4))
    cz.rotation.y = Math.PI
    B.add(cz)
    for (let i = -4; i <= 4; i++) {
      const q = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.62, 0.7), m.obud)
      q.position.set((i * 11.5) / 10, 7.05, Z(204.6))
      q.castShadow = q.receiveShadow = true
      B.add(q)
    }
  } else {
    wyc([[-76.2, 4, 2], [76.2, 4, 2], [85, 66, 1], [83, 71.6, 6], [62, 69.6, 4], [58.6, 60, 6], [58.6, 41, 9], [-58.6, 41, 9], [-58.6, 60, 6], [-62, 69.6, 4], [-83, 71.6, 6], [-85, 66, 1]], dziury, m.obud, -9, 0, 0.5)
    // zagłębienie i szczelina na papier składany
    const G = new Zbior()
    const X = [-61, 0, 61]
    const pr: P2[] = [[245, 40.4], [238.6, 42], [240.6, 62], [246, 83.4], [238, 84.4]]
    G.plat(pr.map(([z, y]) => X.map((x): V3 => [x / 10, y / 10, Z(z)])))
    const s = new THREE.Mesh(G.geometria(0.5, [0, 6, 0]), m.obud)
    s.castShadow = s.receiveShadow = true
    B.add(s)
    const cz = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 1.7), czern)
    cz.position.set(0, 9.1, Z(239.6))
    cz.rotation.y = Math.PI
    B.add(cz)
  }
  // delikatny obrys wymiennej płytki złączy i trójkąt „do góry”
  {
    const [x, y1] = typ === 'd' ? [68.4, 38.2] : [72.6, 46.6]
    const lin = mat('#14161A', 0.7)
    plaski(prost(0, y1, 2 * x, 0.35), lin, 0.05)
    for (const zn of [-1, 1]) plaski(prost(zn * x, y1 / 2 + 2.4, 0.35, y1 - 4.8), lin, 0.05)
  }

  // ── zasilanie: czarne kwadratowe gniazdo z okrągłym otworem i bolcem
  plaski(prost(zas[0], zas[1], 11.6, 12.8, 0.4), mat('#0D0E10', 0.5), -2.4)
  wyc(prost(zas[0], zas[1], 11.4, 12.6, 0.5), [Array.from({ length: 32 }, (_, i): [number, number] => { const a = (-i / 32) * 2 * Math.PI; return [zas[0] + 3.7 * Math.cos(a), zas[1] + 3.7 * Math.sin(a)] })], plast, -2.4, 0.5, 0.2)
  {
    const g = new THREE.CylinderGeometry(0.1, 0.1, 0.34, 20)
    g.rotateX(Math.PI / 2)
    const s = siatka(g, metal, -0.7)
    s.position.x = -zas[0] / 10
    s.position.y = zas[1] / c1 / 10
  }
  // ── USB typu B
  const gl = typ === 'd' ? 0 : 1.7 // w wersji t gniazda są płytsze: za płytą leży tylna ściana korpusu
  plaski(prost(usb[0], usb[1], typ === 'd' ? 13 : 11, typ === 'd' ? 11.6 : 9.8), czern, -1.6 + gl)
  const uB = (w: number, h: number, s: number): O => [[usb[0] - w / 2, usb[1] - h / 2], [usb[0] + w / 2, usb[1] - h / 2], [usb[0] + w / 2, usb[1] + h / 2 - s], [usb[0] + w / 2 - s, usb[1] + h / 2], [usb[0] - w / 2 + s, usb[1] + h / 2], [usb[0] - w / 2, usb[1] + h / 2 - s]]
  wyc(uB(12.2, 11.2, 1.8), [uB(10.8, 9.8, 1.6).reverse() as O], metal, -1.6, 0.6, 0.15)
  klocek(usb[0], usb[1] - 0.3, 5.4, 3, -1.6, 0.3, bialy)
  // ── Ethernet: schodkowe gniazdo, styki, zielona i bursztynowa dioda
  plaski(prost(lan[0], lan[1], typ === 'd' ? 16.4 : 14.6, typ === 'd' ? 14 : 12.4), mat('#1B1D20', 0.5), typ === 'd' ? -2.4 : 0.03)
  wyc(prost(lan[0], lan[1], 16.2, 13.8, 0.4), [prost(lan[0], lan[1], 14.4, 12.2, 0.3).reverse() as O], metal, -0.6, 0.4, 0.15)
  {
    const [x, y] = [lan[0], lan[1] - 0.6]
    plaski([[x - 5.9, y - 4.2], [x + 5.9, y - 4.2], [x + 5.9, y + 2.6], [x + 3, y + 2.6], [x + 3, y + 4.2], [x + 1.7, y + 4.2], [x + 1.7, y + 5.2], [x - 1.7, y + 5.2], [x - 1.7, y + 4.2], [x - 3, y + 4.2], [x - 3, y + 2.6], [x - 5.9, y + 2.6]], czern, -1.6 + gl)
    for (let i = 0; i < 8; i++) klocek(x - 3.55 + i * 1.015, y - 2.9, 0.42, 2.2, gl ? 0.12 : -1.5, gl ? 0.3 : -0.5, zloto)
  }
  for (const [dx, k] of [[4.2, '#6E8A5C'], [-4.2, '#A98A4E']] as [number, string][]) klocek(lan[0] + dx, lan[1] + 4.8, 2.6, 1.5, -2.2, gl ? 0.3 : 0.1, mat(k, 0.35))
  // ── RS-232: gniazdo DB-9 z dwiema nakrętkami
  {
    const [x, y] = com
    const Dk = (w: number, h: number): O => [[x - w / 2 + 1.1, y - h / 2, 1.5], [x + w / 2 - 1.1, y - h / 2, 1.5], [x + w / 2, y + h / 2, 1.5], [x - w / 2, y + h / 2, 1.5]]
    plaski(prost(x, y, 31.4, 12.6, 3), mat('#9DA2A5', 0.35, { metalness: 0.85 }), 0.1)
    wyc(Dk(18.4, 10), [Dk(17, 8.7).reverse() as O], metal, 0, 5.4, 0.15)
    plaski(Dk(17.2, 8.9), mat('#17191B', 0.6), 1.2)
    for (let i = 0; i < 5; i++) klocek(x - 5.54 + i * 2.77, y + 1.42, 0.9, 0.9, 1, 4.4, zloto)
    for (let i = 0; i < 4; i++) klocek(x - 4.155 + i * 2.77, y - 1.42, 0.9, 0.9, 1, 4.4, zloto)
    for (const zn of [-1, 1]) {
      const g = new THREE.CylinderGeometry(0.29, 0.29, 0.5, 6)
      g.rotateX(Math.PI / 2)
      const n = siatka(g, metal, 2.6, true)
      n.position.x = -(x + zn * 12.5) / 10
      n.position.y = y / c1 / 10
      const o = siatka(new THREE.CircleGeometry(0.14, 20), czern, 5.12)
      o.position.x = n.position.x
      o.position.y = n.position.y
    }
  }
  // ── włącznik kołyskowy: wciśnięta góra „I” = włączony
  const kol = new THREE.Group()
  {
    const [x, y] = wlacznik
    plaski(prost(x, y, 14.6, 20.8), czern, -3)
    wyc(prost(x, y, 15, 21.2, 0.8), [prost(x, y, 12, 17, 0.4).reverse() as O], plast, -1, 1.3, 0.25)
    kol.position.set(-x / 10, y / c1 / 10, 0.02)
    T.add(kol)
    // klawisz: dwa płaskie skrzydła załamane na środku
    const G = new Zbior()
    const X = [-5.75, -5.4, 5.4, 5.75]
    const pr: P2[] = [[-8.2, -3.5], [-8.2, 0.55], [-7.7, 1.05], [0, 0.2], [7.7, 1.05], [8.2, 0.55], [8.2, -3.5]]
    G.plat(pr.map(([yy, d]) => X.map((a, i): V3 => [a / 10, yy / 10, (d - (i % 3 ? 0 : 0.35)) / 10])))
    for (const zn of [0, 3]) G.plat([pr.map(([yy, d]): V3 => [X[zn] / 10, yy / 10, (d - 0.35) / 10]), pr.map(([yy]): V3 => [X[zn] / 10, yy / 10, -0.35])])
    const s = new THREE.Mesh(G.geometria(0.4, [0, 0, -0.3]), plast)
    s.castShadow = s.receiveShadow = true
    kol.add(s)
    const zn = plotno(200, 300)
    const c = zn.getContext('2d')!
    c.strokeStyle = c.fillStyle = '#E8EAEA'
    c.lineWidth = 14
    c.fillRect(93, 40, 14, 70)
    c.beginPath()
    c.arc(100, 222, 30, 0, 7)
    c.stroke()
    const nap = new THREE.MeshBasicMaterial({ map: tekstura(zn), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    for (const [od, znk] of [[0.5, 1], [0, -1]] as [number, number][]) {
      const g = new THREE.PlaneGeometry(1.0, 0.75)
      const uv = g.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setY(i, od + uv.getY(i) * 0.5)
      const p = new THREE.Mesh(g, nap)
      p.position.set(0, znk * 0.4, 0.075)
      p.rotation.x = -znk * Math.atan2(0.85, 7.7)
      kol.add(p)
    }
  }
  /** 1 = włączony (góra wciśnięta), 0 = wyłączony */
  const ustaw = (x: number) => { kol.rotation.x = 0.155 - 0.31 * x }
  ustaw(1)
  return { wlacznik: ustaw }
}
