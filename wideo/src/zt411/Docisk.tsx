import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, LEWE, OUT, TLO, TUSZ, clamp01, drga, impuls, k, lerp } from '../hc100/wspolne'
import { IOQ, KOL, PR, ciemno, czerwono, jasno, lerp3, lot, type Kl } from '../zt231/Film'
import { wysun } from '../zt231/Docisk'
import { plotno, tekstura } from '../zt231/model'
import { ET_X, GL_OS, POKR_X, SKOK, tor, type Drukarka } from './model'
import { ZIEL, ZOLTE, cien, czyscGlowice, haslo, oknoSlowa, scenaKoncowa, utworzFilm, zalane, type Budowa, type Koniec } from './Zestaw'
import type { Poza } from './Zasoby'

// „Blado z jednej strony etykiety” na ZT411 i ZT421 (port filmu ZT231): docisk głowicy ustawiany dwoma żółtymi pokrętłami.
// Motyw: blednie lewa połowa kadru tak jak druk, docisk widać jako rząd żółtych słupków na etykiecie, a przy pokrętłach
// cała drukarka szarzeje i zostają tylko żółte części. Pokrętła i liczby na skali pokazują to, co mówi lektor danej wersji.
// „Lewa” strona etykiety to dla patrzącego z przodu strona przy ściance komory (tam stoi wewnętrzne pokrętło).

const BLADO = { od: -1e6, l: 0.1, p: 1 }
const PELNE = { od: -1e6, l: 1, p: 1 }
const SZARY = '#C3C9CD'

// ───────────── własne części (model ich nie ma): słupki nacisku, przetarcia paska grzejnego, szarzenie ─────────────

type Wlasne = {
  slupki: THREE.InstancedMesh
  rysy: THREE.MeshStandardMaterial
  rysyG: THREE.Group
  glina: { m: THREE.MeshStandardMaterial[]; k: THREE.Color[]; r: number[]; g: number } | null
}
const WLASNE = new WeakMap<Drukarka, Wlasne>()
const MOJE = new Set<THREE.Material>()
const wlasne = (d: Drukarka): Wlasne => {
  const jest = WLASNE.get(d)
  if (jest) return jest
  const sl = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 2, 0.06).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.5 }), 40)
  sl.castShadow = sl.receiveShadow = true
  sl.frustumCulled = false
  sl.visible = false
  d.g.add(sl)
  MOJE.add(sl.material as THREE.Material)
  // przetarcia na brązowym pasku grzejnym: jasne rysy w kierunku przesuwu etykiet
  const kk = plotno(2480, 220)
  const c = kk.getContext('2d')!
  let z = 11
  const los = () => (z = (z * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 420; i++) {
    const x = los() * 2480
    const sr = 110 + (los() - 0.5) * 70
    const L = 20 + 120 * los() ** 2
    c.strokeStyle = `rgba(${228 + 20 * los()},${214 + 20 * los()},${190 + 30 * los()},${0.25 + 0.7 * los()})`
    c.lineWidth = 1 + 5 * los() ** 3
    c.beginPath()
    c.moveTo(x, sr - L / 2)
    c.lineTo(x + (los() - 0.5) * 8, sr + L / 2)
    c.stroke()
  }
  const rysy = new THREE.MeshStandardMaterial({ map: tekstura(kk), transparent: true, opacity: 0, roughness: 0.7, side: THREE.DoubleSide, depthWrite: false })
  MOJE.add(rysy)
  const g = new THREE.Group()
  g.position.set(0, -GL_OS[1], -GL_OS[0])
  d.glowica.add(g)
  const X0 = -2.05
  const X1 = 10.25 + d.W
  for (const [z0, y0, z1, y1, v0, v1] of [
    [20.2, 17.0, 19.3, 16.9, 0, 0.5],
    [19.3, 16.9, 18.2, 17.02, 0.5, 1],
  ]) {
    const geo = new THREE.BufferGeometry()
    const e = 0.012
    geo.setAttribute('position', new THREE.Float32BufferAttribute([X0, y0 - e, z0, X1, y0 - e, z0, X0, y1 - e, z1, X1, y1 - e, z1], 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, v0, 1, v0, 0, v1, 1, v1], 2))
    geo.setIndex([0, 2, 1, 1, 2, 3])
    geo.computeVertexNormals()
    const m = new THREE.Mesh(geo, rysy)
    m.renderOrder = 1
    g.add(m)
  }
  g.visible = false
  const w: Wlasne = { slupki: sl, rysy, rysyG: g, glina: null }
  WLASNE.set(d, w)
  d.poZeruj.push(() => {
    sl.visible = false
    g.visible = false
    d.glowica.rotation.z = 0
    d.glowica.position.x = 0
    for (const x of [d.tasma.g, d.wydruk.g]) {
      x.scale.set(1, 1, 1)
      x.position.set(0, 0, 0)
    }
    d.rolka.scale.x = 1
    const q = w.glina
    if (q && q.g > 0) {
      q.m.forEach((m, i) => {
        m.color.copy(q.k[i])
        m.roughness = q.r[i]
      })
      q.g = 0
    }
  })
  return w
}

/** szarzeje wszystko poza żółtymi pokrętłami (i złotą wkładką dźwigni z tego samego materiału) oraz etykietami; g 0..1 */
const glina = (d: Drukarka, g: number) => {
  const w = wlasne(d)
  if (!w.glina) {
    const wyl = new Set<THREE.Material>(MOJE)
    const zbierz = (o: THREE.Object3D, f: (m: THREE.Material) => void) =>
      o.traverse((x) => {
        const m = (x as THREE.Mesh).material
        if (m) for (const y of Array.isArray(m) ? m : [m]) f(y)
      })
    for (const p of d.pokretla) zbierz(p, (m) => wyl.add(m))
    for (const t of [d.tasma, d.tasma2, d.wydruk, ...d.tasmy]) zbierz(t.g, (m) => wyl.add(m))
    const ms = new Set<THREE.MeshStandardMaterial>()
    zbierz(d.g, (m) => {
      if (m instanceof THREE.MeshStandardMaterial && !wyl.has(m)) ms.add(m)
    })
    const m = [...ms]
    w.glina = { m, k: m.map((x) => x.color.clone()), r: m.map((x) => x.roughness), g: 0 }
  }
  const q = w.glina
  if (g <= 0.002) return
  const kol = new THREE.Color(SZARY)
  q.m.forEach((m, i) => {
    if (q.g === 0) {
      q.k[i].copy(m.color)
      q.r[i] = m.roughness
    }
    m.color.copy(q.k[i]).lerp(kol, g)
    m.roughness = lerp(q.r[i], 0.8, g)
  })
  q.g = g
}

/** słupki nacisku na etykiecie tuż za głowicą: wysokości po lewej i prawej w cm; fala 0..1 = wjazd od lewej */
const slupki = (d: Drukarka, l: number, p: number, o: { fala?: number; s?: number; ug?: number; szer?: number; czerw?: number } = {}) => {
  const { fala = 1, s = 2.3, ug = 0.75, szer = d.SZ, czerw = 0 } = o
  const m = wlasne(d).slupki
  m.visible = true
  const [z, y] = tor(s, ug)
  const n = 34
  const M = new THREE.Matrix4()
  const kr = (szer - 0.5) / n
  const zl = new THREE.Color()
  const cz = new THREE.Color('#E8352B')
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / n
    const hh = Math.max(0.02, lerp(l, p, k(x, 0.06, 0.9, (v) => v)) * k(fala * 1.5 - x * 0.5, 0, 1, OUT))
    M.makeScale(kr * 0.68, hh, 0.55)
    M.setPosition(ET_X + 0.25 + kr * (i + 0.5), y + 0.02, z)
    m.setMatrixAt(i, M)
    const a = clamp01(hh / 2.3)
    zl.setRGB(lerp(104, 255, a) / 255, lerp(84, 186, a) / 255, lerp(52, 24, a) / 255, THREE.SRGBColorSpace).lerp(cz, czerw)
    m.setColorAt(i, zl)
  }
  for (let i = n; i < m.count; i++) {
    M.makeScale(0, 0, 0)
    m.setMatrixAt(i, M)
  }
  m.instanceMatrix.needsUpdate = true
  if (m.instanceColor) m.instanceColor.needsUpdate = true
}

/** przetarcia paska grzejnego 0..1 */
const zuzycie = (d: Drukarka, x: number) => {
  const w = wlasne(d)
  w.rysyG.visible = x > 0.003
  w.rysy.opacity = x
}

/** etykiety o widocznej szerokości L (cm, sama etykieta bez podkładu): taśma rozciąga się w poprzek od ścianki */
const etykietyL = (d: Drukarka, L: number, o: Parameters<Drukarka['etykiety']>[0]) => {
  wlasne(d)
  const B0 = d.SZ
  const sk = L / (B0 - 0.4)
  d.etykiety({ ...o, szer: B0 })
  for (const x of [d.tasma.g, d.wydruk.g]) {
    x.scale.x = sk
    x.position.x = ET_X * (1 - sk)
  }
  d.rolka.scale.x = sk
  d.rolka.position.x = ET_X * (1 - sk)
  d.prowadnica.position.x = ET_X + B0 * sk
  return { lewa: ET_X + 0.2 * sk, prawa: ET_X + (B0 - 0.2) * sk }
}

/** punkt na wystającej etykiecie: s = cm od krawędzi odrywania, x = cm od ścianki */
const naEt = (s: number, x: number, ug = 1): V3 => {
  const [z, y] = tor(s, ug)
  return [ET_X + x, y, z]
}

const docisk = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { W, z421 } = H
  const F = z421 ? 1.12 : 1
  const SZ = z421 ? 10.6 : 5.6
  /** środek etykiet w poprzek, pokrętła */
  const XE = ET_X + SZ / 2
  const KX = POKR_X[H.w]
  const XK = (KX[0] + KX[1]) / 2
  const azDo = (c: Kadr, i: number) => (Math.atan2(c.poz[0] - KX[i], c.poz[2] - 19.0) * 180) / Math.PI
  // liczby z instrukcji: szerokość etykiety (cm) i ustawienia startowe pokręteł
  const V = z421
    ? { szeroka: 13, wiecej: 14, srednia: 10.2, start: [2.5, 2.5], srednie: [3, 2], waska: [4, 1], probna: [3, 2], wiersze: [['od 127 mm', '2,5', '2,5'], ['102 mm', '3', '2'], ['76 mm', '3,5', '1'], ['51 mm', '4', '1']], waski: 3 }
    : { szeroka: 9, wiecej: 10, srednia: 7.6, start: [2, 2], srednie: [2.5, 1.5], waska: [3, 1], probna: [3, 1], wiersze: [['od 89 mm', '2', '2'], ['76 mm', '2,5', '1,5'], ['51 mm', '3', '1'], ['25 mm', '4', '1']], waski: 2 }
  const LP = SZ - 0.4 // zwykła etykieta (bez podkładu)

  // ═════ 1. Kod kreskowy blednie z lewej; żółty kadr i „BLADO”, potem blednie połowa kadru ═════
  const STOP = 0.55
  const druk = T(1, 'drukuje')
  const bla = T(1, 'blado')
  const jedn = T(1, 'jednej')
  const s2 = S(2)
  const FL = bla - 0.14 // żółte koło z bladego brzegu etykiety
  const SL0 = FL + 0.32 // słowo dopiero, gdy żółte koło zalało cały kadr
  const SL1 = jedn + 0.46
  const P1 = 2 * SKOK
  const k1: Kl[] = [
    { t: 0, az: -10, el: 57, d: 13.5 * F, cel: [XE + 0.4, 15.4, 23.6], fov: 44, prz: 7 },
    { t: STOP, az: 3, el: 47, d: 16 * F, cel: [XE, 15.6, 23.4], fov: 42, prz: 2 },
    { t: STOP + 0.16, az: 6, el: 42, d: 19.5 * F, cel: [XE, 16.2, 22.6], fov: 40, prz: 1 },
    { t: 1.2, az: 40, el: 8, d: 104 * F, cel: [W / 2, 21.5, 2], fov: 28 },
    { t: druk, az: 24, el: 7, d: 110 * F, cel: [W / 2, 24.6, 2], fov: 28 },
    { t: jedn, az: 16, el: 7, d: 114 * F, cel: [W / 2, 26, 2], fov: 28 },
    { t: s2 - 0.3, az: 10, el: 8, d: 108 * F, cel: [W / 2, 25, 3], fov: 28 },
    { t: s2 + 0.2, az: 8, el: 14, d: 52 * F, cel: [XE + 0.6, 18.4, 16], fov: 28 },
  ]
  const p1 = (d: Drukarka, t: number): Kadr => {
    const p = wysun(t, -0.3, STOP - 0.05, P1) + wysun(t, druk - 0.02, bla + 0.12, SKOK)
    d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'kod', ugiecie: lerp(0.5, 0.95, k(t, STOP - 0.05, STOP + 0.5, OUT)) - 0.14 * drga(t, STOP, 5, 6) - 0.1 * drga(t, bla + 0.1, 5, 6) })
    d.wydruk.gestosc(BLADO)
    return lot(t, k1, { ped: true })
  }
  const s1 = haslo({ tx: 'BLADO', ref: lot(FL + 0.5, k1, { dryf: 0 }), szer: 0.62 })
  B.ujecie({ od: 0, poza: (d, t) => ({ kadr: p1(d, t), ust: jasno({ cien: 0.3, klucz: lerp3(LEWE, PR, k(t, 0.6, 1.1)) }) }) })
  B.ujecie({
    od: FL,
    krag: { p: (t) => naEt(-0.2 + wysun(t, -0.3, STOP - 0.05, P1) + wysun(t, druk - 0.02, bla + 0.12, SKOK) - 1.2, 0.5, 0.95), dl: 0.3 },
    poza: (d, t) => {
      const c = p1(d, t)
      s1(d, c, oknoSlowa(t, SL0, SL1), TUSZ, { dy: -0.9 * (1 - k(t, SL0, SL0 + 0.28, OUT)) })
      return { kadr: c, ust: zalane(ZOLTE, { ...cien(c), cien: 0.3 }) }
    },
  })
  B.dz('druk', 0.0, 0.5, { dl: 0.55 })
  B.dz('klik', STOP, 0.75)
  B.dz('szum', 0.95, 0.45)
  B.dz('druk', druk, 0.42, { dl: bla + 0.1 - druk })
  B.dz('lampka', FL + 0.02, 0.8)
  B.dz('uderzenie', SL0 + 0.02, 0.95)
  B.dz('szum', SL1 - 0.1, 0.45)

  // ═════ 2. Głowica dociska nierówno: nacisk jako żółte słupki ═════
  const dci = T(2, 'dociska')
  const UDER = dci + 0.06
  const moc = T(2, 'mocniej')
  const drg = T(2, 'drugiej')
  const slab = T(2, 'słabiej')
  const s3 = S(3)
  const GLOW: V3 = [XE, 17.6, 21]
  const k2: Kl[] = [
    { t: s2, az: 8, el: 14, d: 52 * F, cel: [XE + 0.6, 18.4, 16], fov: 28 },
    { t: s2 + 0.9, az: 24, el: 12, d: 40 * F, cel: [XE + 0.6, 19, 18], fov: 28 },
    { t: UDER, az: 18, el: 15, d: 34 * F, cel: [XE, 18.2, 21], fov: 28 },
    { t: T(2, 'nierówno') + 0.3, az: 4, el: 20, d: 32 * F, cel: [XE, 17.6, 22.4], fov: 28 },
    { t: moc + 0.1, az: 20, el: 20, d: 24 * F, cel: [ET_X + SZ * 0.72, 17.6, 23], fov: 28 },
    { t: drg, az: 14, el: 20, d: 25 * F, cel: [ET_X + SZ * 0.62, 17.6, 23], fov: 28 },
    { t: slab + 0.05, az: -15, el: 21, d: 23 * F, cel: [ET_X + SZ * 0.3, 17.5, 23], fov: 28 },
    { t: s3 + 0.1, az: -10, el: 22, d: 24 * F, cel: [ET_X + SZ * 0.38, 17.5, 23], fov: 28 },
  ]
  const p2: Poza = (d, t) => {
    d.rozloz((c) => {
      const i = KOL.indexOf(c)
      return 4.2 * k(t, s2 - 0.1 + i * 0.02, s2 + 0.72 + i * 0.02, Easing.in(Easing.quad))
    })
    const g = k(t, s2 + 0.15, s2 + 0.9, IO)
    for (const x of [d.rolka, d.wieszak]) x.position.y += 46 * k(t, s2 - 0.05, s2 + 0.85, Easing.in(Easing.quad))
    d.wieszak.visible = d.rolka.visible = t < s2 + 0.85
    // głowica unosi się i uderza w etykietę; zostaje minimalnie przechylona (mocniej po prawej)
    const spad = k(t, UDER - 0.2, UDER, IN)
    const po = t > UDER ? 1 : 0
    d.glowica.position.y += 4.6 * g * (1 - spad) + po * (0.16 + 0.1 * drga(t, UDER, 8, 9))
    wlasne(d)
    d.glowica.rotation.z = -0.012 * spad - 0.006 * drga(t, UDER, 8, 8)
    const p = P1 + SKOK + wysun(t, UDER + 0.1, s3 + 0.3, 12.5)
    d.etykiety({ posuw: p, wystaje: 2.2 + p - (P1 + SKOK), druk: 'kod', ugiecie: 0.75, od: lerp(-30, -9, k(t, s2 - 0.05, s2 + 0.8, IO)) })
    d.wydruk.gestosc(BLADO)
    if (t > UDER + 0.04) {
      const f = k(t, UDER + 0.04, T(2, 'nierówno') + 0.42, IO)
      const pr = 2.35 + 0.75 * impuls(t, moc - 0.04, 0.42)
      const le = 0.42 - 0.26 * k(t, slab - 0.05, slab + 0.2, OUT) + 0.3 * impuls(t, slab - 0.06, 0.3)
      slupki(d, le, pr, { fala: f })
    }
    return { kadr: lot(t, k2), ust: ciemno({ cienR: 14 * F, cienCel: [XE, 17, 21], klucz: [12, 44, 38], kluczSila: 1.35, niebo: 0.62, otoczenie: 0.42 }) }
  }
  B.ujecie({ od: s2, krag: { p: GLOW, dl: 0.45, przed: 0.16 }, poza: p2 })
  B.podpis('mocniej', naEt(2.3, SZ * 0.86, 0.75), moc - 0.02, drg - 0.06, 150, -330, { tlo: ZOLTE })
  B.podpis('słabiej', naEt(2.3, SZ * 0.16, 0.75), slab - 0.02, s3 - 0.1, -170, -300)
  B.dz('szum', s2 + 0.3, 0.6)
  B.dz('prasa', UDER, 1)
  B.dz('uderzenie', UDER + 0.02, 0.7)
  B.dz('wysun', UDER + 0.2, 0.4)
  B.dz('klik', moc, 0.6)
  B.dz('klik', slab, 0.35)

  // ═════ 3. Pokrywa i dwa żółte pokrętła: reszta drukarki szarzeje ═════
  const otw = T(3, 'otwórz')
  const dwo = T(3, 'dwoma')
  const zol = T(3, 'żółtymi')
  const pok = T(3, 'pokrętłami')
  const wew = T(3, 'wewnętrzne')
  const sci = T(3, 'ściance')
  const zew = T(3, 'zewnętrzne')
  const s4 = S(4)
  const k3: Kl[] = [
    { t: s3, az: 30, el: 9, d: 112 * F, cel: [W / 2, 18, 0], fov: 27 },
    { t: otw + 0.3, az: 42, el: 13, d: 116 * F, cel: [W / 2, 21, 0], fov: 27 },
    { t: T(3, 'docisk') + 0.1, az: 44, el: 15, d: 76 * F, cel: [XK, 20, 8], fov: 27 },
    { t: zol + 0.05, az: 32, el: 17, d: 44 * F, cel: [XK, 19.6, 16], fov: 27 },
    { t: wew - 0.12, az: 28, el: 16, d: 40 * F, cel: [XK, 19.8, 17], fov: 27 },
    { t: wew + 0.4, az: 22, el: 15, d: 21, cel: [KX[0] - 1.4, 20.2, 18], fov: 27 },
    { t: sci + 0.2, az: 12, el: 14, d: 22, cel: [KX[0] - 2.2, 20.2, 18], fov: 27 },
    { t: zew - 0.24, az: 18, el: 15, d: 21, cel: [KX[0] - 1.2, 20.2, 18], fov: 27 },
    { t: zew + 0.46, az: 40, el: 15, d: 21, cel: [KX[1], 20.2, 18], fov: 27 },
    { t: s4 + 0.1, az: 46, el: 16, d: 20, cel: [KX[1] + 0.2, 20.2, 18], fov: 27 },
  ]
  const W0 = wew + 0.3
  const Z0 = zew + 0.32
  const pok3 = (t: number) => {
    const ob = 0.5 * (k(t, zol + 0.05, zol + 0.4, IO) - k(t, pok + 0.08, pok + 0.42, IO))
    return [2 + ob + k(t, W0, W0 + 0.32, IO), 2 + ob + k(t, Z0, Z0 + 0.32, IO)]
  }
  B.ujecie({
    od: s3,
    krag: { p: GLOW, dl: 0.4, przed: 0.06 },
    poza: (d, t) => {
      d.otworz(k(t, otw - 0.06, otw + 0.66, IOQ) + 0.012 * drga(t, otw + 0.66, 5, 7))
      d.etykiety({ posuw: 10.6, wystaje: 2.4, druk: 'kod', ugiecie: 0.75 })
      d.wydruk.gestosc(BLADO)
      const g = k(t, dwo - 0.1, zol + 0.25, IO)
      const [a, b] = pok3(t)
      d.docisk(a, b)
      glina(d, g)
      d.pokaz({ e: 'home', stan: 'idle' }, 1 - 0.9 * g)
      // grupa pokrętła ma początek w y = 0 (oś głowicy), więc pulsuje tylko w poziomie, inaczej podskakuje
      const pul = 1 + 0.1 * impuls(t, zol, 0.36)
      for (const i of [0, 1]) d.pokretla[i].scale.set(pul, 1, pul)
      const c = lot(t, k3)
      const sk = k(t, wew + 0.05, wew + 0.3, OUT)
      d.skala(0, sk, azDo(c, 0), TUSZ, 1.05 + 0.2 * impuls(t, W0, 0.5))
      d.skala(1, k(t, zew + 0.05, zew + 0.3, OUT), azDo(c, 1), TUSZ, 1.05 + 0.2 * impuls(t, Z0, 0.5))
      const bb = k(t, otw + 0.5, zol)
      return { kadr: c, ust: jasno({ cienR: lerp(40, 13, bb), cienCel: lerp3([0, 14, 0], [XK, 19, 17], bb), cien: 0.36 * (1 - 0.6 * g) }) }
    },
  })
  B.podpis('wewnętrzne – przy ściance', [KX[0] - 0.4, 19.2, 20.2], wew + 0.06, zew - 0.2, z421 ? 330 : 360, -280, { tlo: ZOLTE })
  B.podpis('zewnętrzne – bliżej ciebie', [KX[1] - 0.4, 19.2, 20.2], zew + 0.06, s4 - 0.1, z421 ? 110 : 150, z421 ? 170 : 250, { tlo: ZOLTE })
  B.dz('pokrywa', otw + 0.14, 0.7)
  B.dz('pokretlo', zol + 0.4, 0.9)
  B.dz('pokretlo', pok + 0.42, 0.7)
  B.dz('szum', wew + 0.2, 0.4)
  B.dz('pokretlo', W0 + 0.32, 0.9)
  B.dz('szum', zew + 0.18, 0.4)
  B.dz('pokretlo', Z0 + 0.32, 0.9)

  // ═════ 4–5. Szerokość etykiet ustawia pokrętła: jedno ujęcie bez cięcia, z tabelą ustawień startowych ═════
  const s5 = S(5)
  const s6 = S(6)
  const szr = T(4, 'szerokości')
  const dz9 = T(4, z421 ? 'trzynaście' : 'dziewięć')
  const wiec = T(4, 'więcej')
  const oba = T(4, 'oba')
  const dwa = z421 ? T(4, 'pół') - 0.1 : T(4, 'dwa')
  const wez = T(5, 'węższe')
  const wyz = T(5, 'wewnętrzne')
  const niz = T(5, 'zewnętrzne')
  const piec = T(5, 'pięciu')
  const trz = T(5, z421 ? 'cztery' : 'trzy')
  const jed = T(5, 'jeden')
  const XT = ET_X + (z421 ? 6.2 : 4.4) // środek etykiet w najszerszym miejscu
  // przy tabeli szersza ZT421 musi stać dalej w prawo i trochę dalej od kamery
  const DT = z421 ? -3.4 : 0
  const FT = z421 ? F * 1.1 : F
  const k4: Kl[] = [
    // z góry na szerokość etykiety, zbliżenie na pokrętła, odjazd z miejscem na tabelę, jeszcze raz bliżej
    { t: s4, az: 40, el: 22, d: 40 * F, cel: [XK, 18.4, 19], fov: 28 },
    { t: s4 + 0.6, az: 12, el: 30, d: 36 * F, cel: [XT, 18.0, 20.9], fov: 28 },
    { t: dz9 + 0.3, az: 4, el: 30, d: 36 * F, cel: [XT, 18.0, 20.9], fov: 28 },
    { t: wiec + 0.36, az: 0, el: 27, d: 37 * F, cel: [XT, 18.2, 20.8], fov: 28 },
    { t: oba - 0.05, az: 8, el: 14, d: 28 * F, cel: [XK, 19.6, 19], fov: 28 },
    { t: s5, az: 12, el: 13, d: 27 * F, cel: [XK, 19.6, 19], fov: 28 },
    { t: wez + 0.2, az: -2, el: 20, d: 46 * FT, cel: [XK - 8 * F + DT, 18.2, 19.5], fov: 28 },
    { t: wyz + 0.3, az: 8, el: 15, d: 36 * FT, cel: [XK - 6.5 * F + DT, 19.2, 19], fov: 28 },
    { t: niz + 0.36, az: 1, el: 14, d: 35 * FT, cel: [XK - 6.5 * F + DT, 19.2, 19], fov: 28 },
    { t: piec + 0.24, az: -3, el: 24, d: 46 * FT, cel: [XK - 8 * F + DT, 17.8, 20], fov: 28 },
    { t: trz - 0.1, az: 0, el: 15, d: 35 * FT, cel: [XK - 6.4 * F + DT, 19.0, 19], fov: 28 },
    { t: s6 + 0.1, az: 4, el: 14, d: 34 * FT, cel: [XK - 6.4 * F + DT, 19.2, 19], fov: 28 },
  ]
  const WYST = 4.6
  /** szerokość etykiety w cm */
  const szer = (t: number) => {
    let w = LP
    w = lerp(w, V.szeroka, k(t, dz9 - 0.05, dz9 + 0.42, IOQ))
    w = lerp(w, V.wiecej, k(t, wiec - 0.06, wiec + 0.4, IOQ))
    w = lerp(w, V.srednia, k(t, wez - 0.05, wez + 0.5, IOQ))
    w = lerp(w, 5.1, k(t, piec - 0.1, piec + 0.4, IOQ))
    return w
  }
  const OB = 0.34
  const pokW = (t: number) => {
    let v = 3
    v = lerp(v, V.start[0], k(t, oba - 0.12, oba - 0.12 + OB, IO))
    v = lerp(v, V.srednie[0], k(t, wyz, wyz + OB, IO))
    return lerp(v, V.waska[0], k(t, trz - 0.16, trz - 0.16 + OB, IO))
  }
  const pokZ = (t: number) => {
    let v = 3
    v = lerp(v, V.start[1], k(t, dwa - 0.14, dwa - 0.14 + OB, IO))
    v = lerp(v, V.srednie[1], k(t, niz, niz + OB, IO))
    return lerp(v, V.waska[1], k(t, jed - 0.16, jed - 0.16 + OB, IO))
  }
  const ug45 = 0.6
  const poza45: Poza = (d, t) => {
    d.obudowa(false)
    d.rolka.visible = d.wieszak.visible = false
    etykietyL(d, szer(t), { posuw: 4.2, wystaje: WYST, druk: 'puste', ugiecie: ug45 })
    d.docisk(pokW(t), pokZ(t))
    glina(d, 1)
    d.pokaz({ e: 'home', stan: 'idle' }, 0.1)
    const kadr = lot(t, k4, { dryf: 0.6 })
    const sk = k(t, T(4, 'ustaw') - 0.1, T(4, 'ustaw') + 0.2, OUT)
    for (const i of [0, 1]) {
      const akt = i ? impuls(t, dwa - 0.1, 0.5) + impuls(t, niz, 0.5) + impuls(t, jed - 0.14, 0.5) : impuls(t, oba - 0.1, 0.5) + impuls(t, wyz, 0.5) + impuls(t, trz - 0.14, 0.5)
      d.skala(i, sk, azDo(kadr, i), TUSZ, 1.12 + 0.2 * akt)
    }
    return { kadr, ust: jasno({ podloga: false, cienR: 15 * F, cienCel: [XK, 18, 18] }) }
  }
  B.ujecie({ od: s4, krag: { p: [KX[1], 20.4, 19.6], dl: 0.4, przed: 0.06 }, poza: poza45 })
  B.dz('szum', s4 + 0.16, 0.5)
  B.dz('wysun', dz9 + 0.2, 0.45)
  B.dz('wysun', wiec + 0.16, 0.45)
  B.dz('pokretlo', oba - 0.12 + OB, 1)
  B.dz('pokretlo', dwa - 0.14 + OB, 1)
  B.dz('wysun', wez + 0.25, 0.5)
  B.dz('pokretlo', wyz + OB, 1)
  B.dz('pokretlo', niz + OB, 1)
  B.dz('wysun', piec + 0.15, 0.5)
  B.dz('pokretlo', trz - 0.16 + OB, 1)
  B.dz('pokretlo', jed - 0.16 + OB, 1)
  for (let i = 0; i < 4; i++) B.dz('dotyk', szr - 0.06 + i * 0.09, 0.35)
  // wymiar szerokości na etykiecie i tabela ustawień startowych
  const TAB = { wym: szr - 0.1, od: T(5, 'im') - 0.02, doo: s6 }
  const wiersz = (t: number) => k(t, wez + 0.1, wez + 0.5, IOQ) + (V.waski - 1) * k(t, piec, piec + 0.4, IOQ)
  const jestW = T(5, 'im') + 0.12
  B.N.push({
    od: TAB.wym,
    doo: TAB.doo,
    poza: poza45,
    el: (t, kadr) => {
      const w = szer(t)
      const B0 = SZ
      const sk = w / (B0 - 0.4)
      const s = WYST + 0.75
      const a = naEkran(kadr, naEt(s, 0.2 * sk, ug45))
      const b = naEkran(kadr, naEt(s, (B0 - 0.2) * sk, ug45))
      const we = k(t, TAB.wym, TAB.wym + 0.4, OUT)
      const na = k(t, TAB.od, TAB.od + 0.35, OUT)
      const sr = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      // wymiar gaśnie, zanim liczba dojdzie do dolnej krawędzi kadru (najazd na pokrętła)
      const wid = we * (1 - k(Math.max(a[1], b[1], sr[1] + 24), 962, 992) * (1 - k(t, TAB.od - 0.15, TAB.od + 0.1))) * (1 - k(t, TAB.doo - 0.2, TAB.doo - 0.02))
      const L = (x: number, y: number, u: number): [number, number] => [lerp(x, sr[0], 1 - u), lerp(y, sr[1], 1 - u)]
      const A0 = L(a[0], a[1], we)
      const B1 = L(b[0], b[1], we)
      const WR = 104
      const K = [300, 245, 245]
      const wie = wiersz(t)
      const akt = k(t, jestW, jestW + 0.25, OUT)
      const zn = 1 - k(t, TAB.doo - 0.22, TAB.doo - 0.02)
      return (
        <>
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            <g stroke={TUSZ} strokeWidth={5} strokeLinecap="round" opacity={wid}>
              <line x1={A0[0]} y1={A0[1]} x2={B1[0]} y2={B1[1]} />
              <line x1={A0[0]} y1={A0[1] - 20} x2={A0[0]} y2={A0[1] + 20} />
              <line x1={B1[0]} y1={B1[1] - 20} x2={B1[0]} y2={B1[1] + 20} />
            </g>
          </svg>
          <div style={{ position: 'absolute', left: sr[0], top: sr[1] + 26, transform: 'translateX(-50%)', opacity: wid, fontSize: 64, fontWeight: 750, letterSpacing: '-0.03em', color: TUSZ, fontVariantNumeric: 'tabular-nums', whiteSpace: 'pre' }}>{Math.round(w * 10)} mm</div>
          {t > TAB.od && (
            <div style={{ position: 'absolute', left: 60, top: 262, width: 790, color: TUSZ, opacity: zn, transform: `translateX(${-80 * (1 - zn)}px)` }}>
              <div style={{ display: 'flex', height: 74, alignItems: 'center', fontSize: 37, fontWeight: 600, letterSpacing: '-0.02em', opacity: 0.8 * na }}>
                {['Szerokość', 'Wewnętrzne', 'Zewnętrzne'].map((n, i) => (
                  <div key={n} style={{ width: K[i], boxSizing: 'border-box', paddingLeft: i ? 0 : 32, textAlign: i ? 'center' : 'left' }}>{n}</div>
                ))}
              </div>
              <div style={{ position: 'absolute', left: 0, top: 74 + wie * WR, width: 790, height: WR, borderRadius: 20, background: ZOLTE, opacity: akt, transform: `scale(${lerp(0.96, 1, akt)})` }} />
              {V.wiersze.map((r, i) => {
                const x = k(t, TAB.od + 0.05 + i * 0.06, TAB.od + 0.33 + i * 0.06, OUT)
                const n = clamp01(1 - Math.abs(i - wie)) * akt
                return (
                  <div key={i} style={{ position: 'absolute', left: 0, top: 74 + i * WR, width: 790, height: WR, display: 'flex', alignItems: 'center', fontSize: 60, fontWeight: n > 0.5 ? 750 : 600, letterSpacing: '-0.025em', opacity: x * lerp(lerp(0.85, 0.55, akt), 1, n), transform: `translateX(${(1 - x) * -60}px)`, boxSizing: 'border-box', fontVariantNumeric: 'tabular-nums' }}>
                    {r.map((v, j) => (
                      <div key={j} style={{ width: K[j], boxSizing: 'border-box', paddingLeft: j ? 0 : 32, textAlign: j ? 'center' : 'left', whiteSpace: 'pre' }}>{v}</div>
                    ))}
                  </div>
                )
              })}
            </div>
          )}
        </>
      )
    },
  })

  // ═════ 6. Wydruk próbny i poprawka o jedną pozycję ═════
  const wyd = T(6, 'wydrukuj')
  const ety = T(6, 'etykietę')
  const lew = T(6, 'lewej')
  const prz = T(6, 'przekręć')
  const pozy = T(6, 'pozycję')
  const wyz6 = T(6, 'wyżej')
  const bla2 = T(6, 'blado', 2)
  const zew6 = T(6, 'zewnętrzne')
  const s7 = S(7)
  const CIE = bla2 - 0.32
  const k6: Kl[] = [
    { t: s6, az: 44, el: 13, d: 80 * F, cel: [XK, 17.5, 8], fov: 28 },
    { t: wyd - 0.05, az: 26, el: 22, d: 46 * F, cel: [XE, 17.4, 19], fov: 28 },
    { t: ety + 0.5, az: 14, el: 36, d: 34 * F, cel: [XE, 15.4, 23], fov: 28 },
    { t: lew + 0.25, az: 8, el: 36, d: 29 * F, cel: [ET_X + SZ * 0.3, 15.4, 23], fov: 28 },
    { t: T(6, 'wewnętrzne') + 0.1, az: 12, el: 18, d: 24, cel: [KX[0] - 0.2, 19.4, 19.4], fov: 28 },
    { t: pozy + 0.1, az: 10, el: 17, d: 22.5, cel: [KX[0] - 0.2, 19.5, 19.4], fov: 28 },
    { t: wyz6 + 0.35, az: 12, el: 34, d: 31 * F, cel: [XE, 15.8, 22.6], fov: 28 },
    { t: CIE + 0.1, az: 13, el: 35, d: 30 * F, cel: [XE, 15.6, 22.8], fov: 28 },
  ]
  const OK1 = pozy + 0.22 // pokrętło wewnętrzne o działkę wyżej
  B.ujecie({
    od: s6,
    krag: { p: [KX[0], 20.4, 19.6], dl: 0.4, przed: 0.04 },
    poza: (d, t) => {
      d.otworz(1)
      const p0 = wysun(t, wyd - 0.1, ety + 0.5, 2 * SKOK)
      const p = p0 + wysun(t, OK1 + 0.02, CIE + 0.02, SKOK)
      d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'kod', ugiecie: 0.72 - 0.1 * drga(t, ety + 0.5, 5, 6) })
      d.wydruk.gestosc(BLADO, { od: 2 * SKOK + 0.5, l: 1, p: 1 })
      const o = k(t, OK1 - 0.36, OK1, IO)
      d.docisk(V.probna[0] + 0.5 * o, V.probna[1])
      const kadr = lot(t, k6)
      d.skala(0, k(t, prz - 0.1, prz + 0.2, OUT) * (1 - k(t, OK1 + 0.12, OK1 + 0.3)), azDo(kadr, 0), TUSZ, 1.15 + 0.2 * impuls(t, OK1 - 0.3, 0.5))
      const f = k(t, prz - 0.1, prz + 0.3, OUT) * (1 - k(t, OK1 + 0.2, OK1 + 0.42, IN))
      if (f > 0.01) slupki(d, lerp(0.2, 1.6, o) * f, 1.6 * f, { s: 1.7, ug: 0.72 })
      const bb = k(t, s6, wyd + 0.4)
      return { kadr, ust: jasno({ cienR: lerp(30, 13, bb) * F, cienCel: lerp3([0, 15, 6], [XE, 17, 20], bb), cien: 0.3 }) }
    },
  })
  const k6b: Kl[] = [
    { t: CIE - 0.02, az: 12, el: 36, d: 31 * F, cel: [ET_X - 3, 15.6, 23], fov: 28 },
    { t: CIE + 0.3, az: 24, el: 36, d: 28 * F, cel: [ET_X + SZ * 0.72, 15.5, 23], fov: 28 },
    { t: T(6, 'prawej') + 0.15, az: 26, el: 35, d: 27 * F, cel: [ET_X + SZ * 0.76, 15.6, 23], fov: 28 },
    { t: zew6, az: 30, el: 20, d: 24, cel: [KX[1] + 0.4, 19.3, 19.4], fov: 28 },
    { t: zew6 + 0.3, az: 30, el: 20, d: 23.5, cel: [KX[1] + 0.4, 19.3, 19.4], fov: 28 },
    { t: s7 + 0.1, az: 24, el: 30, d: 29 * F, cel: [ET_X + SZ * 0.7, 16.4, 22], fov: 28 },
  ]
  const OK2 = zew6 + 0.24
  B.ujecie({
    od: CIE,
    krag: { p: naEt(2.6, 0.4, 0.72), dl: 0.34 },
    poza: (d, t) => {
      d.otworz(1)
      const p = 2 * SKOK + wysun(t, OK2 - 0.06, s7 - 0.06, SKOK)
      d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'kod', ugiecie: 0.72 })
      d.wydruk.gestosc({ od: -1e6, l: 1, p: 0.02 }, { od: 2 * SKOK + 0.5, l: 1, p: 1 })
      const o = k(t, OK2 - 0.34, OK2, IO)
      d.docisk(V.probna[0] + 0.5, V.probna[1] + 0.5 * o)
      const kadr = lot(t, k6b)
      d.skala(1, k(t, zew6 - 0.3, zew6 - 0.05, OUT) * (1 - k(t, OK2 + 0.16, OK2 + 0.34)), azDo(kadr, 1), TUSZ, 1.15 + 0.2 * impuls(t, OK2 - 0.3, 0.5))
      const f = k(t, zew6 - 0.3, zew6, OUT) * (1 - k(t, OK2 + 0.1, OK2 + 0.3, IN))
      if (f > 0.01) slupki(d, 1.6 * f, lerp(0.2, 1.6, o) * f, { s: 1.7, ug: 0.72 })
      return { kadr, ust: jasno({ cienR: 13 * F, cienCel: [XE, 17, 20], cien: 0.3, klucz: LEWE }) }
    },
  })
  B.napis('blado po lewej', T(6, 'blado') - 0.04, prz - 0.06)
  B.napis('wewnętrzne o pozycję wyżej', prz + 0.02, CIE - 0.16)
  B.napis('blado po prawej', bla2 - 0.04, zew6 - 0.16)
  B.napis('zewnętrzne o pozycję wyżej', zew6 + 0.02, s7 - 0.14)
  B.dz('druk', wyd - 0.1, 0.45, { dl: ety + 0.58 - wyd })
  B.dz('klik', ety + 0.5, 0.6)
  B.dz('szum', prz + 0.1, 0.35)
  B.dz('pokretlo', OK1, 1)
  B.dz('druk', OK1 + 0.02, 0.45, { dl: CIE - OK1 })
  B.dz('szum', CIE + 0.12, 0.6)
  B.dz('pokretlo', OK2, 1)
  B.dz('druk', OK2 - 0.04, 0.45, { dl: s7 - OK2 })

  // ═════ 7. Za mocno: czerwone koło z pokrętła, pasek grzejny się wyciera ═════
  const dok = T(7, 'dokręcaj')
  const zap = T(7, 'zapas')
  const zby = T(7, 'zbyt')
  const zuz = T(7, 'szybciej')
  const glo = T(7, 'głowicę')
  const s8 = S(8)
  const k7: Kl[] = [
    { t: s7, az: -14, el: 12, d: 40 * F, cel: [XK, 18.6, 18], fov: 28 },
    { t: zap, az: 6, el: 11, d: 30 * F, cel: [XK, 19, 18.4], fov: 28 },
    { t: zby, az: 9, el: 11, d: 28.5 * F, cel: [XK, 19, 18.4], fov: 28 },
  ]
  const ZAP = zap + 0.14
  const p7 = (czerw: boolean): Poza => (d, t) => {
    d.obudowa(false)
    d.rolka.visible = d.wieszak.visible = false
    const wcisk = k(t, ZAP - 0.1, ZAP, IN)
    const o = k(t, dok - 0.1, ZAP - 0.06, Easing.bezier(0.5, 0, 0.6, 1))
    d.glowica.position.y += -0.16 * wcisk - 0.14 * drga(t, ZAP, 9, 8)
    d.docisk(lerp(V.probna[0] + 0.5, 4, o), lerp(V.probna[1] + 0.5, 4, o))
    d.etykiety({ posuw: 10.6, wystaje: 3, druk: 'puste', ugiecie: 0.6 })
    const kadr = lot(t, k7)
    d.skala(0, 1, azDo(kadr, 0), TUSZ, 1.2 + 0.3 * impuls(t, ZAP - 0.08, 0.4))
    d.skala(1, 1, azDo(kadr, 1), TUSZ, 1.2 + 0.3 * impuls(t, ZAP - 0.08, 0.4))
    if (czerw) slupki(d, 2.6, 2.6, { fala: k(t, ZAP - 0.04, ZAP + 0.3, OUT), s: 1.7, ug: 0.6, czerw: k(t, ZAP, ZAP + 0.3) })
    const u = { podloga: false, cienR: 14 * F, cienCel: [XK, 18, 17] as V3 }
    return { kadr, ust: czerw ? czerwono(u) : jasno(u) }
  }
  B.ujecie({ od: s7, krag: { p: naEt(2.6, SZ * 0.7, 0.72), dl: 0.36 }, poza: p7(false) })
  B.ujecie({ od: ZAP - 0.1, krag: { p: [KX[1], 20.4, 19.6], dl: 0.32 }, poza: p7(true) })
  const k7b: Kl[] = [
    { t: zby - 0.06, az: -22, el: -30, d: 40 * F, cel: [XK - 1, 17.4, 17], fov: 28 },
    { t: T(7, 'docisk'), az: 6, el: -27, d: 28 * F, cel: [XK, 17.6, 17], fov: 28 },
    { t: zuz + 0.1, az: 16, el: -24, d: 21 * F, cel: [XK + 1, 17.8, 17.2], fov: 28 },
    { t: s8 + 0.1, az: 26, el: -22, d: 16.5 * F, cel: [XK + 2.4, 18, 17.2], fov: 28 },
  ]
  B.ujecie({
    od: zby - 0.06,
    krag: { p: [XK, 17.2, 20.6], dl: 0.34 },
    poza: (d, t) => {
      d.obudowa(false)
      for (const g of [d.mech, d.czujnik, d.prowadnica, d.rolka, d.wieszak, d.kalka, d.belka, d.trzpienie, d.napinacz]) g.visible = false
      d.tasma.g.visible = d.wydruk.g.visible = false
      d.glowica.rotation.x = -0.5
      d.docisk(4, 4)
      zuzycie(d, k(t, zuz, glo + 0.1, (x) => x))
      // cała głowica drży, gdy pasek się wyciera
      d.glowica.position.x = t > zuz && t < glo + 0.2 ? 0.05 * Math.sin(t * 95) : 0
      return { kadr: lot(t, k7b), ust: czerwono({ podloga: false, cienR: 12 * F, cienCel: [XK, 17, 15], klucz: [10, 20, 46], kluczSila: 1.8 }) }
    },
  })
  B.napis('za mocno', ZAP - 0.02, zby - 0.12, { rozm: 72 })
  B.napis('głowica zużywa się szybciej', zuz - 0.02, s8 - 0.1, { y: 900 })
  B.dz('pokretlo', dok + 0.22, 0.9)
  B.dz('pokretlo', ZAP - 0.06, 1)
  B.dz('prasa', ZAP, 1)
  B.dz('lampka', ZAP - 0.08, 0.7)
  B.dz('szum', zby + 0.1, 0.5)
  B.dz('oderwij', zuz + 0.3, 0.5)
  B.dz('oderwij', zuz + 0.62, 0.4)

  // ═════ 8. Równo od brzegu do brzegu: zielony kadr i „GOTOWE” ═════
  const br1 = T(8, 'brzegu')
  const br2 = T(8, 'brzegu', 2)
  const got = T(8, 'gotowe')
  const s9 = S(9)
  const PB = T(9, 'blado') - 0.12 // w następnej scenie kadr jeszcze raz blednie
  const GF = got - 0.14 // zielone koło z równego wydruku
  const G0 = GF + 0.32
  const G1 = PB - 0.04
  const k8: Kl[] = [
    { t: s8 - 0.1, az: 40, el: 18, d: 120 * F, cel: [W / 2, 17, 1], fov: 28 },
    { t: T(8, 'jest') + 0.06, az: 22, el: 26, d: 60 * F, cel: [XE, 16, 14], fov: 28 },
    { t: br1 - 0.04, az: 2, el: 46, d: 12.5 * F, cel: [ET_X + 0.3, 15.2, 23.4], fov: 34 },
    { t: br2 + 0.04, az: 6, el: 46, d: 12.5 * F, cel: [ET_X + SZ - 0.4, 15.2, 23.4], fov: 34 },
    { t: got + 0.04, az: 18, el: 7, d: 110 * F, cel: [W / 2, 25, 2], fov: 28 },
    { t: G1, az: 10, el: 7, d: 114 * F, cel: [W / 2, 25.6, 2], fov: 28 },
    { t: PB + 0.5, az: 6, el: 8, d: 104 * F, cel: [W / 2, 24, 3], fov: 28 },
  ]
  const p8 = (d: Drukarka, t: number): Kadr => {
    d.rozloz((c) => {
      const i = KOL.indexOf(c)
      const a = s8 - 0.1 + (KOL.length - i) * 0.016
      return 1.2 * (1 - k(t, a, a + 0.44, Easing.bezier(0.5, 0, 0.9, 0.6)))
    })
    const p = wysun(t, s8 + 0.3, br1 - 0.04, 2 * SKOK) + wysun(t, PB - 0.14, PB + 0.4, SKOK)
    d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'kod', ugiecie: 0.9 - 0.1 * drga(t, br1 - 0.04, 5, 6) })
    d.wydruk.gestosc(PELNE, { od: 2 * SKOK + 0.5, l: 0.1, p: 1 })
    return lot(t, k8)
  }
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(G0 + 0.3, k8, { dryf: 0 }), szer: 0.7 })
  B.ujecie({ od: s8, krag: { p: [XK, 17.6, 20.2], dl: 0.4, przed: 0.1 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: jasno({ ...cien(c), cien: 0.3 }) } } })
  B.ujecie({
    od: GF,
    krag: { p: naEt(1.5, SZ / 2, 0.9), dl: 0.3 },
    poza: (d, t) => {
      const c = p8(d, t)
      s8w(d, c, oknoSlowa(t, G0, G1), '#FFFFFF', { dy: -0.9 * (1 - k(t, G0, G0 + 0.28, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, cien(c)) }
    },
  })
  B.ujecie({ od: PB, krag: { p: naEt(2.2, 0.5, 0.9), dl: 0.34 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.dz('szum', s8 + 0.1, 0.6)
  B.dz('uderzenie', s8 + 0.36, 0.9)
  B.dz('druk', s8 + 0.34, 0.45, { dl: br1 - s8 - 0.4 })
  B.dz('wysun', br2 - 0.1, 0.5)
  B.dz('lampka', GF + 0.02, 0.9)
  B.dz('uderzenie', G0 + 0.02, 1)
  B.dz('druk', PB - 0.14, 0.4, { dl: 0.5 })
  B.dz('szum', PB + 0.04, 0.4)

  // ═════ 9. Czyszczenie głowicy, potem serwis ═════
  const wyc = T(9, 'wyczyść')
  const to = T(9, 'to')
  const zgl = T(9, 'zgłoś')
  const k9: Kl[] = [
    { t: wyc - 0.14, az: 18, el: -22, d: 28 * F, cel: [XK - 2, 17.8, 18], fov: 28 },
    { t: wyc + 0.4, az: 12, el: -24, d: 24 * F, cel: [XK - 1.6, 17.9, 18], fov: 28 },
    { t: to + 0.1, az: 8, el: -24, d: 24 * F, cel: [XK + 1.6, 17.9, 18], fov: 28 },
    { t: zgl + 0.1, az: 2, el: -24, d: 29 * F, cel: [XK + 1, 17.8, 18], fov: 28 },
  ]
  const PASEK: V3 = [XK, 17.9, 19.4]
  B.ujecie({
    od: wyc - 0.14,
    krag: { p: [XK, 17.4, 20.8], dl: 0.4, przed: 0.04 },
    poza: (d, t) => {
      d.obudowa(false)
      for (const g of [d.mech, d.czujnik, d.prowadnica, d.rolka, d.wieszak, d.kalka, d.belka, d.trzpienie, d.napinacz]) g.visible = false
      d.tasma.g.visible = d.wydruk.g.visible = false
      d.glowica.rotation.x = -0.16
      czyscGlowice(d, t, wyc + 0.12, to + 0.08)
      return { kadr: lot(t, k9), ust: ciemno({ cienR: 12 * F, cienCel: [XK, 17, 17], klucz: [8, 18, 46], kluczSila: 1.9, niebo: 0.7, otoczenie: 0.5 }) }
    },
  })
  B.napis('alkohol izopropylowy 99,7%', wyc + 0.02, zgl - 0.2, { rozm: 58 })
  B.dz('szum', wyc, 0.5)
  B.dz('wysun', wyc + 0.5, 0.5)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: PASEK })

  // połowa kadru blednie tak jak etykieta: w scenie 1 po słowie i w scenie 9 przy „dalej blado”
  const blednie = (t: number) => Math.max(k(t, SL1 - 0.06, SL1 + 0.36, OUT) * (1 - k(t, s2 - 0.04, s2 + 0.3, IO)), t > PB ? k(t, PB + 0.1, PB + 0.42, OUT) * (1 - k(t, wyc - 0.16, wyc + 0.2, IO)) : 0)
  B.N.push({
    od: SL1 - 0.1,
    doo: wyc + 0.24,
    el: (t) => {
      const b = blednie(t)
      if (b <= 0.002) return null
      return <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(228,233,236,.93) 0%, rgba(228,233,236,.88) 24%, rgba(228,233,236,.62) 38%, rgba(228,233,236,.2) 52%, rgba(228,233,236,0) 62%)', transform: `translateX(${(b - 1) * 1250}px)` }} />
    },
  })
  return q
}

export const Zt411Docisk = utworzFilm('ZT411', docisk)
export const Zt421Docisk = utworzFilm('ZT421', docisk)
