import * as THREE from 'three'
import { zaokr } from '../zt231/model'
import type { P2 } from './skorupa'

// Złącza z tyłu ZD620 i ZD621 według rysunków z instrukcji Zebry (strony 24 i 41): patrząc od tyłu, od lewej zasilanie, USB Host,
// USB, a w klapce modułu Ethernet i RS-232. Środki w mm: x w prawo patrząc od przodu, y nad blatem.
export const ZLACZA = {
  dc: { x: 70, y: 13.6 },
  host: { x: 54.6, y: 14.2 },
  usb: { x: 38.4, y: 13.2 },
  eth: { x: 17, y: 14.2 },
  com: { x: -24, y: 14.2 },
} as const

export const tyl = (typ: 'd' | 't', Z: (zr: number) => number, B: THREE.Group, obud: THREE.Material) => {
  /** odległość tylnej płyty od czoła na wysokości y */
  const zr = (y: number) => (typ === 'd' ? 215.2 : 262 + (4.1 * (y - 1.6)) / 96.8) + 0.05
  const mat = (c: string, r: number, o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, side: THREE.DoubleSide, ...o })
  const czern = new THREE.MeshBasicMaterial({ color: '#050607', side: THREE.DoubleSide })
  const metal = mat('#C3C7CA', 0.28, { metalness: 0.9 })
  const bialy = mat('#E4E6E6', 0.45)
  const zloto = mat('#D0A040', 0.35, { metalness: 0.8 })
  const siatka = (g: THREE.BufferGeometry, m: THREE.Material, d: number, y: number, cien = false) => {
    // rysowane w układzie [x, y] od przodu, obrócone na tył; d = wysunięcie w mm
    const s = new THREE.Mesh(g, m)
    s.position.z = Z(zr(y) + d)
    s.rotation.y = Math.PI
    s.castShadow = cien
    s.receiveShadow = true
    B.add(s)
    return s
  }
  const obrys = (P: [number, number, number?][]) => zaokr(P.map(([x, y, r]) => [-x, y, r ?? 0] as [number, number, number]), 5).map(([x, y]) => new THREE.Vector2(x / 10, y / 10))
  const prost = (x: number, y: number, w: number, h: number, r = 0): [number, number, number][] => [[x - w / 2, y - h / 2, r], [x + w / 2, y - h / 2, r], [x + w / 2, y + h / 2, r], [x - w / 2, y + h / 2, r]]
  const plaski = (P: [number, number, number?][], m: THREE.Material, d: number, y: number) => siatka(new THREE.ShapeGeometry(new THREE.Shape(obrys(P))), m, d, y)
  /** ramka: obrys zewnętrzny i otwór, wysunięta o d */
  const ramka = (P: [number, number, number?][], W: [number, number, number?][], m: THREE.Material, d: number, y: number, od = -0.5) => {
    const s = new THREE.Shape(obrys(P))
    s.holes.push(new THREE.Path(obrys(W)))
    const g = new THREE.ExtrudeGeometry(s, { depth: (d - od) / 10, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 2, curveSegments: 8 })
    return siatka(g, m, od, y, true)
  }
  const klocek = (x: number, y: number, w: number, h: number, d0: number, d1: number, m: THREE.Material) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w / 10, h / 10, (d1 - d0) / 10), m)
    s.position.set(x / 10, y / 10, Z(zr(y) + (d0 + d1) / 2))
    s.receiveShadow = true
    B.add(s)
    return s
  }
  const { dc, host, usb, eth, com } = ZLACZA

  // zasilanie: czarne kwadratowe gniazdo z okrągłym otworem i bolcem
  ramka(prost(dc.x, dc.y, 14, 15.4, 1), prost(dc.x, dc.y, 11.6, 13, 0.4), obud, 0.7, dc.y)
  plaski(prost(dc.x, dc.y, 12, 13.4, 0.4), mat('#0D0E10', 0.5), 0.15, dc.y)
  {
    const k = siatka(new THREE.RingGeometry(0.29, 0.36, 40), mat('#1E2023', 0.4), 0.25, dc.y)
    k.position.set(dc.x / 10, dc.y / 10, k.position.z)
    const c = siatka(new THREE.CircleGeometry(0.29, 40), czern, 0.24, dc.y)
    c.position.set(dc.x / 10, dc.y / 10, c.position.z)
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 20), metal)
    b.rotation.x = Math.PI / 2
    b.position.set(dc.x / 10, dc.y / 10, Z(zr(dc.y) + 0.7))
    B.add(b)
  }
  // USB Host: pionowe gniazdo typu A
  ramka(prost(host.x, host.y, 10.6, 18.6, 0.8), prost(host.x, host.y, 6.9, 14.5, 0.3), obud, 0.8, host.y)
  plaski(prost(host.x, host.y, 7.1, 14.7, 0.3), czern, 0.12, host.y)
  ramka(prost(host.x, host.y, 6.8, 14.4, 0.5), prost(host.x, host.y, 5.7, 13.3, 0.3), metal, 1, host.y)
  klocek(host.x + 1.1, host.y, 2, 11.4, 0, 0.9, bialy)
  for (let i = 0; i < 4; i++) klocek(host.x - 0.05, host.y - 3.6 + i * 2.4, 0.3, 1.2, 0.2, 0.8, zloto)
  // USB typu B: kwadratowe gniazdo ze ściętymi górnymi rogami
  ramka(prost(usb.x, usb.y, 15.2, 14.8, 0.8), prost(usb.x, usb.y, 11.6, 10.9, 0.3), obud, 0.8, usb.y)
  plaski(prost(usb.x, usb.y, 11.8, 11.1, 0.3), czern, 0.12, usb.y)
  const uB = (w: number, h: number, s: number): [number, number, number?][] => [[usb.x - w / 2, usb.y - h / 2], [usb.x + w / 2, usb.y - h / 2], [usb.x + w / 2, usb.y + h / 2 - s], [usb.x + w / 2 - s, usb.y + h / 2], [usb.x - w / 2 + s, usb.y + h / 2], [usb.x - w / 2, usb.y + h / 2 - s]]
  ramka(uB(11.4, 10.7, 1.8), uB(10.4, 9.7, 1.6), metal, 1, usb.y)
  klocek(usb.x, usb.y - 0.3, 5.4, 3, 0, 0.95, bialy)

  // klapka modułu: cienkie linie podziału i uchwyt u góry
  {
    const lin = mat('#0B0C0D', 0.7)
    const [x0, x1, y0, y1] = [30, -52, 4.6, 33]
    for (const [x, y, w, h] of [[x0, (y0 + y1) / 2, 0.45, y1 - y0], [x1, (y0 + y1) / 2, 0.45, y1 - y0], [(x0 + x1) / 2, y1, x0 - x1 + 0.45, 0.45]]) plaski(prost(x, y, w, h), lin, 0.12, y)
    plaski(prost(-12, 30.8, 28, 1.1, 0.5), lin, 0.12, 30.8)
    plaski(prost(-12, 31.5, 27, 0.4, 0.2), mat('#5A5E61', 0.45), 0.14, 31.5)
  }
  // Ethernet RJ45: schodkowe gniazdo, styki, zielona i żółta dioda
  ramka(prost(eth.x, eth.y, 18.4, 17.6, 0.8), prost(eth.x, eth.y, 14.9, 12.9, 0.3), obud, 0.6, eth.y)
  plaski(prost(eth.x, eth.y, 15.1, 13.1, 0.3), mat('#777C80', 0.35, { metalness: 0.8 }), 0.12, eth.y)
  {
    const [x, y] = [eth.x, eth.y + 0.7]
    plaski([[x - 5.9, y - 4.2], [x + 5.9, y - 4.2], [x + 5.9, y + 2.6], [x + 3, y + 2.6], [x + 3, y + 4.2], [x + 1.7, y + 4.2], [x + 1.7, y + 5.2], [x - 1.7, y + 5.2], [x - 1.7, y + 4.2], [x - 3, y + 4.2], [x - 3, y + 2.6], [x - 5.9, y + 2.6]], czern, 0.2, y)
    for (let i = 0; i < 8; i++) klocek(x - 3.55 + i * 1.015, y - 2.9, 0.42, 2.2, 0.15, 0.4, zloto)
  }
  const dioda = (x: number, kolor: string) => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#4B5154', roughness: 0.4, emissive: new THREE.Color(kolor), emissiveIntensity: 0 })
    klocek(x, eth.y - 5.2, 2.6, 1.5, 0, 0.5, m)
    return m
  }
  const zielona = dioda(eth.x + 5.6, '#4BE03A')
  const zolta = dioda(eth.x - 5.6, '#FFB01F')
  // RS-232: gniazdo DB-9 z dwiema nakrętkami
  {
    const D = (w: number, h: number): [number, number, number][] => [[com.x - w / 2 + 1.1, com.y - h / 2, 1.5], [com.x + w / 2 - 1.1, com.y - h / 2, 1.5], [com.x + w / 2, com.y + h / 2, 1.5], [com.x - w / 2, com.y + h / 2, 1.5]]
    plaski(prost(com.x, com.y, 31.6, 13, 1), mat('#9DA2A5', 0.35, { metalness: 0.85 }), 0.15, com.y)
    ramka(D(18.4, 10), D(17, 8.7), metal, 5.4, com.y, 0)
    plaski(D(17.2, 8.9), mat('#17191B', 0.6), 1.2, com.y)
    for (let i = 0; i < 5; i++) klocek(com.x - 5.54 + i * 2.77, com.y + 1.42, 0.9, 0.9, 1, 4.4, zloto)
    for (let i = 0; i < 4; i++) klocek(com.x - 4.155 + i * 2.77, com.y - 1.42, 0.9, 0.9, 1, 4.4, zloto)
    for (const zn of [-1, 1]) {
      const g = new THREE.CylinderGeometry(0.29, 0.29, 0.5, 6)
      const n = new THREE.Mesh(g, metal)
      n.rotation.x = Math.PI / 2
      n.position.set((com.x + zn * 12.5) / 10, com.y / 10, Z(zr(com.y) + 2.6))
      n.castShadow = true
      B.add(n)
      const o = new THREE.Mesh(new THREE.CircleGeometry(0.14, 20), czern)
      o.rotation.y = Math.PI
      o.position.set((com.x + zn * 12.5) / 10, com.y / 10, Z(zr(com.y) + 5.13))
      B.add(o)
    }
  }
  return { zr, diodyLan: (z: number, a: number) => { zielona.emissiveIntensity = z; zolta.emissiveIntensity = a } }
}
export type Tyl = ReturnType<typeof tyl>
export type { P2 }
