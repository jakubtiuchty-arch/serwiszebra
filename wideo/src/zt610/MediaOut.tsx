import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, bieg, czerwono, jasno, lot, type Kl } from '../zt231/Film'
import { ALERTY, GUZIK, KAFEL, LISTA_JAKOSC, WIERSZ, type StanEkranu } from './ekrany'
import { CZ_O, DROGA, ET_X, R_NAP, R_PROW, SKOK, ZIELONY, naCzujniku, tor, type Drukarka } from './model'
import { M, NAW_KAT, R_EK, R_LISTA, R_WYBOR, ZIEL, cien, haslo, lotMenu, miesz, oknoSlowa, otwarta, panel, przesunTasme, scenaKoncowa, utworzFilm, wBok, zalane, zamknij, type Budowa, type Koniec, type Ujecie } from './Zestaw'

// ───────────────────────── czujnik etykiet: światło z dolnej części i złote pokrętło ─────────────────────────

/** szerokość etykiet w tym filmie (podkład, cm): obok zostaje wolne miejsce, w którym stoi źle ustawione światło */
export const szerEt = (d: { W: number }) => (d.W ? 7.6 : 5.6)
/** wysokość [n] źródła światła, spodu górnej części i etykiet w szczelinie czujnika */
const N_DOL = -0.13
const N_GORA = 0.17

type Czesci = {
  gora: THREE.Object3D[]
  zlote: THREE.Group
  zrodlo: THREE.Mesh
  mZ: THREE.MeshBasicMaterial
  slup: THREE.Mesh
  mS: THREE.MeshBasicMaterial
  plama: THREE.Mesh
  mP: THREE.MeshBasicMaterial
  luna: THREE.Mesh
  mL: THREE.MeshBasicMaterial
  odb: THREE.Mesh
  mO: THREE.MeshBasicMaterial
}
const PAM = new WeakMap<Drukarka, Czesci>()
/** oś złotego pokrętła przesuwu czujnika [z, y] */
const [ZK, YK] = naCzujniku(0.1, -1.72)
/** dzieli czujnik modelu na część górną i dolną, dodaje światło w szczelinie i karbowanie złotego pokrętła; powstaje raz */
export const czesci = (d: Drukarka): Czesci => {
  const jest = PAM.get(d)
  if (jest) return jest
  const wn = (z: number, y: number) => -(z - CZ_O.z) * Math.sin(CZ_O.a) + (y - CZ_O.y) * Math.cos(CZ_O.a)
  const gora: THREE.Object3D[] = []
  const kolo: THREE.Mesh[] = []
  const b = new THREE.Box3()
  const s = new THREE.Vector3()
  for (const c of d.czujnik.children) {
    if (!(c instanceof THREE.Mesh)) continue
    b.setFromObject(c, true)
    // obiekty czujnika leżą w układzie mechanizmu: zdejmij przesunięcie grup nadrzędnych
    c.geometry.computeBoundingBox()
    b.copy(c.geometry.boundingBox!)
    b.getCenter(s)
    if (b.max.x < -2.9) continue // płyta mocująca na ściance
    if (Math.abs(s.z - ZK) < 0.03 && Math.abs(s.y - YK) < 0.03) kolo.push(c)
    else if (wn(s.z, s.y) > 0) gora.push(c)
  }
  if (kolo.length !== 2 || gora.length < 5) throw new Error(`MediaOut: inny czujnik w modelu (${kolo.length}, ${gora.length})`)
  const C = d.czujnik
  // złote pokrętło: dysk modelu obraca się wokół własnej osi, karby na obwodzie pokazują obrót
  const zlote = new THREE.Group()
  zlote.position.set(0, YK, ZK)
  C.add(zlote)
  kolo[0].geometry.computeBoundingBox()
  const zl = kolo.map((c) => [c, c.geometry.boundingBox!.max.y - c.geometry.boundingBox!.min.y] as const).sort((p, q) => q[1] - p[1])
  const [xa, xb] = [zl[0][0].geometry.boundingBox!.min.x, zl[0][0].geometry.boundingBox!.max.x]
  for (const c of kolo) {
    zlote.add(c)
    c.position.set(0, -YK, -ZK)
  }
  const karb = new THREE.MeshStandardMaterial({ color: '#7A5A08', roughness: 0.6 })
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2
    const m = new THREE.Mesh(new THREE.BoxGeometry(xb - xa - 0.1, 0.05, 0.05), karb)
    m.position.set((xa + xb) / 2, 0.945 * Math.sin(a), 0.945 * Math.cos(a))
    m.rotation.x = -a
    zlote.add(m)
  }
  const swiec = (o: Partial<THREE.MeshBasicMaterialParameters> = {}) => new THREE.MeshBasicMaterial({ color: ZIELONY, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, ...o })
  const siatka = (g: THREE.BufferGeometry, m: THREE.Material, ro: number) => {
    const q = new THREE.Mesh(g, m)
    q.renderOrder = ro
    q.rotation.x = -CZ_O.a
    q.visible = false
    C.add(q)
    return q
  }
  const kolko = (r: number) => new THREE.CircleGeometry(r, 56).rotateX(-Math.PI / 2)
  const rad = document.createElement('canvas')
  rad.width = rad.height = 256
  {
    const c = rad.getContext('2d')!
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128)
    g.addColorStop(0, 'rgba(255,255,255,.95)')
    g.addColorStop(0.45, 'rgba(255,255,255,.6)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
  }
  const mZ = swiec({ polygonOffset: true, polygonOffsetFactor: -2 })
  const mS = swiec()
  const mP = swiec({ polygonOffset: true, polygonOffsetFactor: -6 })
  const mL = swiec({ map: new THREE.CanvasTexture(rad), polygonOffset: true, polygonOffsetFactor: -5 })
  const mO = swiec({ polygonOffset: true, polygonOffsetFactor: -2 })
  const cz: Czesci = {
    gora,
    zlote,
    zrodlo: siatka(kolko(0.3), mZ, 2),
    mZ,
    slup: siatka(new THREE.CylinderGeometry(0.2, 0.2, 1, 48, 1, true), mS, 5),
    mS,
    plama: siatka(kolko(0.32), mP, 4),
    mP,
    luna: siatka(kolko(1.0), mL, 3),
    mL,
    odb: siatka(kolko(0.3), mO, 2),
    mO,
  }
  PAM.set(d, cz)
  const P = gora.map((g) => g.position.clone())
  const wroc = () => {
    gora.forEach((g, i) => g.position.copy(P[i]))
    zlote.rotation.x = 0
    for (const m of [cz.zrodlo, cz.slup, cz.plama, cz.luna, cz.odb]) m.visible = false
  }
  d.poZeruj.push(wroc)
  wroc()
  return cz
}

export type StanCz = {
  /** położenie światła w poprzek toru (cm) */
  x: number
  /** o ile cm górna część czujnika jest uniesiona (widok rozsunięty) */
  roz?: number
  /** jasność światła 0..1 */
  moc?: number
  /** 0 = światło idzie w górę do odbiornika, 1 = zatrzymuje je etykieta (zielona plamka na papierze) */
  zas?: number
  /** obrót złotego pokrętła (rad); domyślnie wynika z położenia światła */
  obr?: number
}
/** ustawia czujnik etykiet; zwraca punkt światła na wysokości etykiet (świat) */
export const ustawCzujnik = (d: Drukarka, { x, roz = 0, moc = 1, zas = 0, obr }: StanCz): V3 => {
  const c = czesci(d)
  const [sa, ca] = [Math.sin(CZ_O.a), Math.cos(CZ_O.a)]
  for (const g of c.gora) {
    g.position.y += ca * roz
    g.position.z -= sa * roz
  }
  d.ruchome.position.y += ca * roz
  d.ruchome.position.z -= sa * roz
  c.zlote.rotation.x = obr ?? x * 2.2
  const poloz = (m: THREE.Object3D, n: number) => {
    const [z, y] = naCzujniku(0, n)
    m.position.set(x, y, z)
  }
  const jest = moc > 0.01
  for (const m of [c.zrodlo, c.slup, c.odb]) m.visible = jest
  c.plama.visible = c.luna.visible = jest && zas > 0.01
  const gorny = lerp(N_GORA + roz, 0.0, zas)
  poloz(c.zrodlo, N_DOL - 0.02)
  c.mZ.color.set(ZIELONY).lerp(new THREE.Color('#FFFFFF'), 0.45).multiplyScalar(1.5)
  c.mZ.opacity = moc
  poloz(c.slup, (N_DOL + gorny) / 2)
  c.slup.scale.y = Math.max(0.01, gorny - N_DOL)
  c.mS.color.set(ZIELONY).multiplyScalar(1.15)
  c.mS.opacity = 0.62 * moc
  poloz(c.plama, 0.03)
  c.mP.color.set(ZIELONY).lerp(new THREE.Color('#FFFFFF'), 0.35).multiplyScalar(1.7)
  c.mP.opacity = moc * zas
  poloz(c.luna, 0.025)
  c.mL.color.set(ZIELONY)
  c.mL.opacity = 0.95 * moc * zas
  poloz(c.odb, N_GORA + roz - 0.02)
  c.odb.visible = jest && zas < 0.5
  c.mO.color.set(ZIELONY).lerp(new THREE.Color('#FFFFFF'), 0.3).multiplyScalar(1.3)
  c.mO.opacity = moc * (1 - zas)
  return M(x, ...(naCzujniku(0, 0).reverse() as [number, number]))
}

/** miejsce toru (cm od krawędzi odrywania) pod światłem czujnika */
export const S_SW = (() => {
  for (let s = -DROGA; s < 0; s += 0.01) if (tor(s)[0] >= CZ_O.z) return s
  throw new Error('MediaOut: tor nie przechodzi przez czujnik')
})()
/** posuw, przy którym w świetle stoi przerwa albo otwór (0) albo środek etykiety (0.5) */
export const posuwDla = (u: number) => ((S_SW % SKOK) + SKOK) % SKOK + u * SKOK

// ───────────────────────── film ─────────────────────────

// „Media Out” na ZT610 i ZT620: etykiety są założone, a drukarka ich nie widzi.
// Motyw: zielone światło z dolnej części czujnika etykiet. Szuka celu: najpierw świeci w pustą szczelinę i obok etykiet, potem jedzie
// za złotym pokrętłem na etykiety, trafia w otwór, przechodzi przez przerwę między etykietami i zalewa cały kadr zielenią (GOTOWE).
// Górna część czujnika unosi się (widok rozsunięty), bo etykiety idą w szczelinie 3 mm i zakrywałyby światło.
// Diody Media Out (Indicator Lights): STATUS i SUPPLIES świecą na czerwono.

const ALERT: StanEkranu = ALERTY.mediaOut
const GOTOWA: StanEkranu = { e: 'home', stan: 'idle' }
const ROZOWE = '#F6D9D6'
const ZIELONKAWE = '#D6EBDC'
const alarm = (d: Drukarka) => {
  panel(d, ['r', null, null, 'r', null])
  d.pokaz(ALERT)
}
const zielona = (d: Drukarka) => {
  panel(d, ['g', null, null, null, null])
  d.pokaz(GOTOWA)
}
/** odkryty czujnik: drzwi otwarte, głowica, taśma i boczne płyty schowane */
const odkryte = (d: Drukarka) => {
  d.otworz(1)
  otwarta(d, 1)
  d.odslon(1)
  d.plyty(false)
}
/** miejsce toru (cm od krawędzi odrywania), w którym etykiety mają z = z0 */
const naTorze = (z0: number) => {
  for (let s = -DROGA; s < 0; s += 0.01) if (tor(s)[0] >= z0) return s
  return 0
}

type Okno = {
  od: number
  doo: number
  poza: Ujecie['poza']
  /** środek i promień okna (px) */
  P: (t: number) => [number, number, number]
  /** 0 = światło nie trafia (czerwony pierścień), 1 = trafia (zielony) */
  widzi: (t: number) => number
  /** punkt głównego kadru, z którego wychodzi okno */
  nitka?: (t: number) => [number, number]
  opis?: [string, number, number][]
}
/** okrągłe okno ze zbliżeniem etykiet i światła */
const okno = (B: Budowa, q: Okno) => {
  B.ujecie({
    od: q.od,
    doo: q.doo,
    sc: (t) => {
      const R = q.P(t)[2]
      return R < 1.5 ? 'M0 0Z' : `M${(960 - R).toFixed(1)} 540A${R.toFixed(1)} ${R.toFixed(1)} 0 1 1 ${(960 + R).toFixed(1)} 540A${R.toFixed(1)} ${R.toFixed(1)} 0 1 1 ${(960 - R).toFixed(1)} 540Z`
    },
    styl: (t) => {
      const [x, y] = q.P(t)
      return { transform: `translate(${(x - 960).toFixed(1)}px, ${(y - 540).toFixed(1)}px)` }
    },
    poza: q.poza,
  })
  B.N.push({
    od: q.od,
    doo: q.doo,
    el: (t) => {
      const [x, y, R] = q.P(t)
      if (R < 3) return null
      const kol = miesz(CZERW, '#1FAF55', q.widzi(t))
      const n = q.nitka?.(t)
      const dl = n ? Math.hypot(n[0] - x, n[1] - y) : 0
      return (
        <div style={{ opacity: 1 - k(t, q.doo - 0.12, q.doo) }}>
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            {n && dl > R + 20 && (
              <>
                <line x1={n[0]} y1={n[1]} x2={x + ((n[0] - x) * R) / dl} y2={y + ((n[1] - y) * R) / dl} stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" />
                <line x1={n[0]} y1={n[1]} x2={x + ((n[0] - x) * R) / dl} y2={y + ((n[1] - y) * R) / dl} stroke={kol} strokeWidth={5} strokeLinecap="round" />
              </>
            )}
            <circle cx={x} cy={y} r={R + 7} fill="none" stroke="#FFFFFF" strokeWidth={24} />
            <circle cx={x} cy={y} r={R + 5} fill="none" stroke={kol} strokeWidth={14} />
          </svg>
          {(q.opis ?? []).map(([tx, a, b], i) => {
            const w = k(t, a, a + 0.2, OUT) * (1 - k(t, b - 0.12, b))
            return w > 0.01 ? (
              <div key={i} style={{ position: 'absolute', left: x, top: y + R + 62, transform: `translate(-50%,-50%) scale(${lerp(0.85, 1, w)})`, opacity: w, background: kol, color: '#FFFFFF', borderRadius: 18, padding: '8px 28px 12px', fontSize: 50, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.1, whiteSpace: 'pre' }}>{tx}</div>
            ) : null
          })}
        </div>
      )
    },
  })
}

const media = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED, W } = H
  const F = H.z620 ? 1.13 : 1
  const P = W / 2
  const SZ = szerEt({ W })
  /** taśma barwiąca szersza od etykiet */
  const KT = SZ + 1.8
  /** prawa krawędź etykiet i prawy koniec czujnika */
  const XE = ET_X + SZ
  const XM = 10.3 + W
  /** światło: obok etykiet, na etykiecie, dokładnie w otworze */
  const X_OBOK = XE + 2.2
  const X_ET = XE - 1.5
  const X_OTW = ET_X + 2.8
  const ROZ = 3.8 // o tyle unosi się górna część czujnika
  const et = (d: Drukarka, o: Parameters<Drukarka['etykiety']>[0] = {}) => d.etykiety({ posuw: posuwDla(0.5), wystaje: 0.6, druk: 'druk', ugiecie: 0.8, szer: SZ, ...o })
  /** punkt na wysokości etykiet pod światłem (świat) */
  const swiatlo = (x: number, u = 0, n = 0.03): V3 => {
    const [z, y] = naCzujniku(u, n)
    return M(x, y, z)
  }
  /** 0 = światło mija etykiety, 1 = pada na etykietę */
  const naEtykiecie = (x: number) => 1 - k(x, XE - 0.14, XE + 0.14, (v) => v)

  // ═════ 1. Druk staje: Media Out, a etykiety są w środku ═════
  const STOP = 0.5
  const ZAP = 1.2 // diody i ekran zmieniają się, gdy kamera stoi przy panelu
  const ALARM = T(1, 'media') - 0.14
  const zal = T(1, 'a')
  const s2 = S(2)
  const k1: Kl[] = [
    { t: 0, az: 30, el: 13, d: 34, cel: [1.6, 27.4, 21], fov: 28 },
    { t: STOP, az: 22, el: 11, d: 37, cel: [0.6, 27.2, 21], fov: 28 },
    { t: ZAP + 0.05, az: -6, el: 5, d: 56, cel: [-7.4, 24.8, 24], fov: 28 },
    { t: 1.75, az: -9, el: 5, d: 58, cel: [-7.4, 24.8, 24], fov: 28 },
    { t: ALARM + 0.1, az: -5, el: 6, d: 118 * F, cel: [P, 24.5, 0], fov: 28 },
    { t: zal + 0.02, az: -2, el: 6, d: 116 * F, cel: [P, 24.5, 0], fov: 28 },
    { t: T(1, 'są') + 0.25, az: 44, el: 20, d: 84 * F, cel: [4 + P, 26, -4], fov: 28 },
    { t: s2 + 0.3, az: 52, el: 22, d: 72 * F, cel: [4 + P, 26.5, -6], fov: 28 },
  ]
  const s1 = haslo({ tx: 'MEDIA OUT', ref: lot(ALARM + 0.35, k1, { dryf: 0 }), szer: 0.8 })
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k1)
    d.otworz(k(t, zal - 0.06, zal + 0.6, IOQ))
    const p = bieg(t, -0.3, STOP - 0.05, 20)
    d.barwiaca({ szer: KT, posuw: p })
    et(d, { posuw: p, wystaje: Math.min(9.4, -0.2 + p), gora: 1, ugiecie: lerp(0.55, 0.95, k(t, STOP - 0.05, STOP + 0.5, OUT)) - 0.14 * drga(t, STOP, 5, 6) })
    if (t < ZAP) zielona(d)
    else alarm(d)
    s1(d, c, oknoSlowa(t, ALARM + 0.24, zal + 0.1), '#FFFFFF', { dy: -0.9 * (1 - k(t, ALARM + 0.24, ALARM + 0.5, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: ALARM, krag: { p: H.EKR, dl: 0.34 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: czerwono(cien(c)) } } })
  B.podpis('etykiety są', M(XE, 29.8, -13.4), T(1, 'etykiety') + 0.3, s2 - 0.06, 270, -250)
  B.dz('druk', 0, 0.5, { dl: 0.5 })
  B.dz('klik', STOP, 0.8)
  B.dz('szum', 0.9, 0.4)
  B.dz('lampka', ZAP, 0.9)
  B.dz('lampka', ALARM, 0.7)
  B.dz('uderzenie', ALARM + 0.24, 1)
  B.dz('pokrywa', zal + 0.1, 0.55)

  // ═════ 2. Światło w pustej szczelinie czujnika: etykiety idą górą. Potem etykiety dołem, ale światło stoi obok nich ═════
  const nie = T(2, 'nie')
  const zla = T(2, 'złą')
  const alb = T(2, 'albo')
  const obok = T(2, 'obok')
  const s3 = S(3)
  const XS = (t: number) => XM - 0.75 - 1.1 * k(t, s2 + 0.3, s2 + 0.8) + 1.1 * k(t, s2 + 1.0, s2 + 1.5)
  const GC = naCzujniku(-1, 2.42) // etykiety na wierzchu czujnika
  const k2: Kl[] = [
    { t: s2, az: 74, el: 6, d: 15, cel: M(XM, 25.5, 6.3), fov: 28 },
    { t: nie + 0.5, az: 78, el: 5, d: 17, cel: M(XM - 0.2, 25.8, 6.3), fov: 28 },
    { t: zla, az: 66, el: 16, d: 34 + W, cel: M(4.6 + P, 26.8, 4), fov: 28 },
    { t: alb + 0.4, az: 60, el: 19, d: 36 + W, cel: M(4.4 + P, 26.8, 4), fov: 28 },
  ]
  B.ujecie({
    od: s2,
    krag: { p: M(XE, 29.8, -13.4), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k2)
      odkryte(d)
      et(d, { posuw: 1.2 * (t - s2), gora: 1 })
      ustawCzujnik(d, { x: XS(t), moc: k(t, s2 + 0.1, s2 + 0.4) })
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: ROZOWE }) }
    },
  })
  B.napis('czujnik nie widzi etykiet', nie - 0.05, T(2, 'idą') - 0.05)
  B.podpis('etykiety idą górą', M(XE - 0.4, GC[1] + 0.12, GC[0]), zla - 0.25, alb - 0.02, -330, -210)
  const k2b: Kl[] = [
    { t: alb, az: 46, el: 34, d: 32, cel: M(XE - 0.2, 26.4, 5.6), fov: 28 },
    { t: obok, az: 38, el: 36, d: 27, cel: M(XE, 26.6, 5.8), fov: 28 },
    { t: s3 + 0.3, az: 32, el: 36, d: 25, cel: M(XE, 26.6, 5.8), fov: 28 },
  ]
  const x2 = (t: number) => X_OBOK + 1.3 * (1 - k(t, alb + 0.25, obok + 0.1))
  B.ujecie({
    od: alb,
    krag: { p: () => swiatlo(XM - 0.75), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k2b)
      odkryte(d)
      et(d)
      ustawCzujnik(d, { x: x2(t), roz: ROZ * k(t, alb + 0.05, alb + 0.65, OUT) })
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: ROZOWE }) }
    },
  })
  B.napis('światło obok etykiet', obok - 0.3, s3 - 0.06)
  B.dz('szum', s2, 0.4)
  B.dz('lampka', s2 + 0.2, 0.8)
  B.dz('wysun', zla - 0.3, 0.5)
  B.dz('powietrze', alb + 0.2, 0.5)
  B.dz('nasun', obok - 0.2, 0.5)

  // ═════ 3. Pokrywa, dźwignia, taśma barwiąca na zewnątrz ═════
  const pdn = T(3, 'podnieś')
  const obr = T(3, 'obróć')
  const wyj = T(3, 'wyjmij')
  const s4 = S(4)
  const k3: Kl[] = [
    { t: s3, az: 26, el: 14, d: 104 * F, cel: [1 + P, 23, 0], fov: 28 },
    { t: pdn + 0.6, az: 38, el: 16, d: 94 * F, cel: [2 + P, 25, 2], fov: 28 },
    { t: obr + 0.35, az: 62, el: 13, d: 48, cel: M(8 + W, 30.6, 9), fov: 28 },
    { t: wyj, az: 52, el: 17, d: 62 * F, cel: M(6 + W, 30.4, 5), fov: 28 },
    { t: s4 + 0.2, az: 42, el: 22, d: 70 * F, cel: M(6 + W, 29.5, 2), fov: 28 },
  ]
  B.ujecie({
    od: s3,
    krag: { p: () => swiatlo(X_OBOK), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3)
      d.otworz(k(t, pdn - 0.05, pdn + 0.6, IOQ))
      const o = k(t, obr + 0.05, obr + 0.7, IO)
      otwarta(d, o)
      const w = k(t, wyj + 0.1, wyj + 1.15, IN)
      if (w < 1) {
        d.barwiaca({ kat: NAW_KAT * o, szer: KT })
        przesunTasme(d, (48 + W) * w)
      } else d.kalka.visible = false
      et(d, { gora: 1 })
      alarm(d)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.podpis('dźwignia', M(11.6 + W, 34.0, 15.0), obr - 0.05, wyj - 0.12, 260, 200)
  B.napis('wyjmij taśmę barwiącą', wyj - 0.05, s4 - 0.1)
  B.dz('pokrywa', pdn + 0.1, 0.8)
  B.dz('dzwignia', obr + 0.4, 0.9)
  B.dz('nasun', wyj + 0.5, 0.7)
  B.dz('wysun', wyj + 0.8, 0.5)

  // ═════ 4. Koniec etykiet: pod napinaczem, przez czujnik, pod głowicą; prowadnica do krawędzi ═════
  const pro = T(4, 'prowadź')
  const nap = T(4, 'napinaczem')
  const pcz = T(4, 'przez')
  const czu = T(4, 'czujnik')
  const pgl = T(4, 'pod', 2)
  const glo = T(4, 'głowicą')
  const dos = T(4, 'dosuń')
  const s5 = S(5)
  const TR: [number, number][] = [
    [s4, naTorze(-8)],
    [pro, naTorze(-7)],
    [nap - 0.1, naTorze(-3.2)],
    [nap + 0.15, naTorze(R_NAP.z)],
    [pcz, naTorze(R_PROW.z + 0.4)],
    [czu + 0.1, naTorze(CZ_O.z)],
    [pgl - 0.05, naTorze(10.6)],
    [glo + 0.2, naTorze(18.4)],
    [glo + 0.5, 0.6],
    [s5 + 9, 0.6],
  ]
  const surowy = (t: number) => {
    let i = 0
    while (i < TR.length - 2 && t >= TR[i + 1][0]) i++
    return lerp(TR[i][1], TR[i + 1][1], clamp01((t - TR[i][0]) / (TR[i + 1][0] - TR[i][0])))
  }
  const czolo = (t: number) => [-4, -3, -2, -1, 0, 1, 2, 3, 4].reduce((a, i) => a + surowy(t + i * 0.03), 0) / 9
  const PROW = [dos + 0.1, T(4, 'krawędzi') + 0.1] as const
  const k4: Kl[] = [
    { t: s4, az: 96, el: 20, d: 42 + W, cel: M(2.6 + P, 26.0, -5), fov: 28 },
    { t: nap, az: 90, el: 15, d: 32 + W, cel: M(3 + P, 25.2, -0.5), fov: 28 },
    { t: czu, az: 76, el: 14, d: 30 + W, cel: M(3.6 + P, 26.2, 5.6), fov: 28 },
    { t: glo + 0.2, az: 62, el: 11, d: 32 + W, cel: M(3.4 + P, 27.4, 13), fov: 28 },
    { t: dos + 0.3, az: 54, el: 10, d: 33 + W, cel: M(3.4 + P, 27.6, 14.4), fov: 28 },
  ]
  /** etykiety kończą się w punkcie cz toru */
  const konEt = (d: Drukarka, cz: number) => {
    et(d, { posuw: cz + 40, pusta: 'puste', druk: 'puste' })
    d.wydruk.g.visible = false
    d.tasma.ustaw(-DROGA - 0.6, cz, (s) => tor(s, 0.8), ET_X, cz + 40, 'puste', SZ)
  }
  B.ujecie({
    od: s4,
    krag: { p: M(XE, 29.6, -13.9), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4)
      d.otworz(1)
      otwarta(d, 1)
      d.plyty(false)
      d.kalka.visible = false
      konEt(d, czolo(t))
      d.prowadnica.position.x += 3.0
      ustawCzujnik(d, { x: X_OBOK, roz: 2.4 * k(t, pcz - 0.55, pcz - 0.05, OUT) * (1 - k(t, pgl + 0.05, pgl + 0.5, IN)), moc: 0 })
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  // prowadnica z bliska: podniesiona głowica zasłaniałaby ją, więc widok jest już bez niej
  const k4b: Kl[] = [
    { t: dos - 0.12, az: 44, el: 30, d: 31, cel: M(XE + 1.4, 26.6, 9), fov: 28 },
    { t: s5 + 0.3, az: 32, el: 36, d: 23, cel: M(XE + 0.4, 26.6, 8.6), fov: 28 },
  ]
  B.ujecie({
    od: dos - 0.12,
    krag: { p: M(ET_X + SZ / 2, 28.4, 19.4), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4b)
      odkryte(d)
      et(d)
      d.prowadnica.position.x += 3.0 * (1 - k(t, PROW[0], PROW[1], IO))
      ustawCzujnik(d, { x: X_OBOK, moc: 0 })
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  const SC = naCzujniku(0, 0)
  B.podpis('napinacz', M(XE + 1.6, R_NAP.y, R_NAP.z), nap - 0.1, pcz - 0.12, -250, 210)
  B.podpis('czujnik', M(XM + 0.3, SC[1] - 1, SC[0]), pcz - 0.05, pgl - 0.1, 250, 130)
  B.napis('pod głowicą', pgl - 0.05, dos - 0.12)
  B.podpis('prowadnica', (t) => M(XE + 0.45 + 3.0 * (1 - k(t, PROW[0], PROW[1], IO)), 26.9, 9.9), dos + 0.2, s5 - 0.08, 330, 90)
  B.dz('szum', s4, 0.4)
  B.dz('wysun', nap + 0.05, 0.6)
  B.dz('powietrze', pcz - 0.4, 0.4)
  B.dz('wysun', czu + 0.05, 0.5)
  B.dz('klik', pgl + 0.48, 0.5)
  B.dz('nasun', glo + 0.2, 0.5)
  B.dz('wysun', PROW[0] + 0.15, 0.6)
  B.dz('klik', PROW[1], 0.7)

  // ═════ 5. Zielone światło czujnika (mocne wejście muzyki); złote pokrętło prowadzi je na etykiety ═════
  const zie = T(5, 'zielone')
  const ma = T(5, 'ma')
  const pad = T(5, 'padać')
  const cz2 = T(5, 'czujnik')
  const psz = T(5, 'przesuwasz')
  const zlo = T(5, 'złotym')
  const s6 = S(6)
  const JAZDA = [psz + 0.05, T(5, 'pokrętłem') + 0.6] as const
  const x5 = (t: number) => lerp(X_OBOK, X_ET, k(t, JAZDA[0], JAZDA[1], IO))
  const [ZK, YK] = naCzujniku(0.1, -1.72)
  const KOLO: V3 = M(XM + 0.2, YK - 0.62, ZK + 0.2) // widoczny brzeg złotego pokrętła
  const k5: Kl[] = [
    { t: s5, az: 34, el: 38, d: 17, cel: M(X_OBOK - 0.4, 26.0, 6.4), fov: 28 },
    { t: zie, az: 30, el: 38, d: 21, cel: M(X_OBOK - 0.9, 26.3, 6.2), fov: 28 },
    { t: pad + 0.5, az: 26, el: 42, d: 22, cel: M(XE - 0.2, 26.1, 6.2), fov: 28 },
    { t: cz2, az: 34, el: 38, d: 24, cel: M(XE + 0.6, 26, 6.2), fov: 28 },
    { t: zlo - 0.1, az: 74, el: 4, d: 15.5, cel: M(XM, 24.6, 8.0), fov: 28 },
    { t: s6 + 0.3, az: 80, el: 0, d: 12.5, cel: M(XM, 24.2, 8.0), fov: 28 },
  ]
  const p5 = (d: Drukarka, t: number) => {
    odkryte(d)
    et(d)
    const x = x5(t)
    ustawCzujnik(d, { x, roz: ROZ, moc: k(t, s5 + 0.05, s5 + 0.3), zas: naEtykiecie(x) })
    return x
  }
  B.ujecie({
    od: s5,
    krag: { p: () => swiatlo(X_OBOK), dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k5)
      const x = p5(d, t)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: miesz(TLO, ZIELONKAWE, naEtykiecie(x)) }) }
    },
  })
  B.podpis('zielone światło', () => swiatlo(X_OBOK, 0, 1.4), zie - 0.05, ma - 0.1, 330, -120)
  // cel na etykiecie: przerywany pierścień, w który światło ma trafić
  const pierscien = (od: number, doo: number, x: number, wej: (t: number) => number) =>
    B.N.push({
      od,
      doo,
      el: (t, kadr) => {
        const we = k(t, od, od + 0.26, SPR)
        const wy = k(t, doo - 0.16, doo)
        const r = 0.72 * lerp(1.7, 1, clamp01(we))
        const pt = Array.from({ length: 49 }, (_, i) => naEkran(kadr, swiatlo(x + r * Math.cos((i / 48) * Math.PI * 2), r * Math.sin((i / 48) * Math.PI * 2))).map((v) => v.toFixed(1)).join(' '))
        const kol = miesz(TUSZ, '#1FAF55', wej(t))
        return (
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: clamp01(we * 2) * (1 - wy) }}>
            <path d={`M${pt.join('L')}Z`} fill="none" stroke="#FFFFFF" strokeWidth={12} />
            <path d={`M${pt.join('L')}Z`} fill="none" stroke={kol} strokeWidth={6} strokeDasharray="20 14" strokeDashoffset={-40 * (t - od)} />
          </svg>
        )
      },
    })
  pierscien(pad - 0.05, cz2 + 0.1, X_ET, () => 0)
  B.napis('światło na etykiety', T(5, 'na') - 0.1, cz2 - 0.05)
  B.podpis('złote pokrętło', KOLO, zlo - 0.1, s6 - 0.1, 300, 130)
  const kO5 = (t: number): Kl[] => [{ t: 0, az: 22, el: 50, d: 25, cel: swiatlo(lerp(X_OBOK - 0.9, X_ET, k(t, JAZDA[0], JAZDA[1], IO)), 0, 0.2), fov: 28 }]
  const OTW5 = psz - 0.25
  const naPokretle = (t: number) => naEkran(lot(t, k5), swiatlo(x5(t), 0, 0.2)) as [number, number]
  okno(B, {
    od: OTW5,
    doo: s6,
    poza: (d, t) => {
      const c = lot(t, kO5(t), { dryf: 0 })
      const x = p5(d, t)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: miesz(TLO, ZIELONKAWE, naEtykiecie(x)) }) }
    },
    P: (t) => {
      const a = k(t, OTW5, OTW5 + 0.36, SPR)
      const n = naPokretle(t)
      // przed następną sceną okno wraca do światła, z którego wyszło
      const z = 1 - k(t, s6 - 0.3, s6 - 0.04, IN)
      const o = clamp01(a) * z
      return [lerp(n[0], 480, o), lerp(n[1], 560, o), 285 * a * z]
    },
    widzi: (t) => naEtykiecie(x5(t)),
    nitka: naPokretle,
    opis: [['światło trafia', JAZDA[1] - 0.5, s6 - 0.28]],
  })
  B.dz('lampka', s5 + 0.1, 1)
  B.dz('prad', s5 + 0.2, 0.4)
  B.dz('dotyk', pad, 0.5)
  B.dz('wysun', OTW5 + 0.1, 0.4)
  B.dz('pokretlo', JAZDA[0] + 0.35, 0.8)
  B.dz('nasun', JAZDA[0] + 0.6, 0.5)
  B.dz('klik', JAZDA[1], 0.8)

  // ═════ 6. Etykiety z otworem: światło dokładnie w otworze ═════
  const otw = T(6, 'otworem')
  const ust = T(6, 'ustaw')
  const dok = T(6, 'dokładnie')
  const s7 = S(7)
  const TRAF = T(6, 'otworze') + 0.12
  const x6 = (t: number) => lerp(X_ET, X_OTW, 0.62 * k(t, ust + 0.1, dok - 0.1, IO) + 0.38 * k(t, dok + 0.05, TRAF, IO))
  /** ile światła zatrzymuje papier: 0, gdy plamka mieści się w otworze */
  const zas6 = (t: number) => k(Math.abs(x6(t) - X_OTW), 0.16, 0.5, (v) => v)
  const pos6 = (t: number) => posuwDla(0) + 2 * SKOK * k(t, s6 - 0.1, otw + 0.25, OUT)
  const k6: Kl[] = [
    { t: s6, az: 34, el: 46, d: 24, cel: M(2.4, 26.0, 7.6), fov: 28 },
    { t: ust, az: 26, el: 48, d: 19, cel: M(2.4, 26.0, 7.0), fov: 28 },
    { t: TRAF, az: 20, el: 44, d: 14.5, cel: M(X_OTW + 0.3, 26.1, 6.7), fov: 28 },
    { t: s7 + 0.3, az: 14, el: 38, d: 15, cel: M(X_OTW + 0.3, 26.7, 6.6), fov: 28 },
  ]
  B.ujecie({
    od: s6,
    krag: { p: KOLO, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6)
      odkryte(d)
      et(d, { posuw: pos6(t), druk: 'otwor', pusta: 'otwor' })
      const z = zas6(t)
      ustawCzujnik(d, { x: x6(t), roz: ROZ, zas: z })
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: miesz(TLO, ZIELONKAWE, 1 - z) }) }
    },
  })
  B.napis('etykiety z otworem', otw - 0.1, ust - 0.1)
  pierscien(ust - 0.05, TRAF + 0.5, X_OTW, (t) => 1 - zas6(t))
  B.napis('światło w otworze', dok - 0.05, s7 - 0.1)
  B.dz('druk', s6 + 0.05, 0.4, { dl: 0.7 })
  B.dz('pokretlo', ust + 0.35, 0.7)
  B.dz('nasun', ust + 0.5, 0.4)
  B.dz('klik', TRAF - 0.02, 0.9)
  B.dz('lampka', TRAF, 0.9)

  // ═════ 7. Taśma na miejsce, dźwignia w dół; Menu › Print › Sensors › Manual Calibration ═════
  const zaz = T(7, 'załóż')
  const opu = T(7, 'opuść')
  const zab = T(7, 'dźwignię') + 0.3
  const eka = T(7, 'na')
  const wyb = T(7, 'wybierz')
  const dru = T(7, 'druk')
  const sen = T(7, 'czujniki')
  const rec = T(7, 'ręczną')
  const kal = T(7, 'kalibrację')
  const s8 = S(8)
  const k7: Kl[] = [
    { t: s7, az: 46, el: 20, d: 66 * F, cel: M(6 + W, 29.6, 4), fov: 28 },
    { t: opu, az: 58, el: 14, d: 52, cel: M(8 + W, 30.4, 8), fov: 28 },
    { t: eka, az: 50, el: 12, d: 58, cel: M(7 + W, 30, 9), fov: 28 },
  ]
  B.ujecie({
    od: s7,
    krag: { p: () => swiatlo(X_OTW), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7)
      d.otworz(1)
      const kat = t < opu - 0.02 ? 1 : zamknij(d, t, opu, zab)
      if (t < opu - 0.02) otwarta(d, 1)
      d.barwiaca({ kat: NAW_KAT * kat, szer: KT })
      przesunTasme(d, (44 + W) * (1 - k(t, s7 + 0.05, zaz + 0.62, OUT)))
      et(d)
      alarm(d)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  const k7b: Kl[] = [
    { t: eka - 0.2, az: -14, el: 6, d: 66, cel: [-8.0, 24.4, 24], fov: 27 },
    { t: wyb - 0.1, az: -4, el: 4, d: 30, cel: H.EKR, fov: 27 },
    { t: wyb + 0.3, az: 0, el: 3.6, d: 20, cel: H.EKR, fov: 27 },
  ]
  B.ujecie({
    od: eka - 0.16,
    krag: { p: M(11.6 + W, 32, 14), dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k7b)
      alarm(d)
      d.barwiaca({ szer: KT })
      et(d)
      return { kadr: c, ust: czerwono(cien(c)) }
    },
  })
  B.napis('załóż taśmę', zaz - 0.1, opu - 0.12)
  B.napis('dźwignia w dół', opu - 0.05, eka - 0.16)
  lotMenu(
    B,
    [
      { od: wyb - 0.04, e: ALERT, tr: wyb + 0.12, traf: true, r: R_EK(KAFEL[1] + 60) },
      { od: dru - 0.06, e: { e: 'druk' }, tr: sen - 0.02, traf: 2, r: R_EK(WIERSZ(2)[1] + 38) },
      { od: sen + 0.26, e: { e: 'druk', sensory: 1 }, tr: rec + 0.05, traf: 3, r: R_EK(WIERSZ(3)[1] + 38) },
      { od: rec + 0.32, e: { e: 'kal' }, tr: kal + 0.34, traf: true, r: R_EK(GUZIK[1] + 42) },
      { od: kal + 0.64, e: { e: 'koniec' } },
    ],
    s8 + 0.2,
    { krag: { p: H.EKR, dl: 0.34 } }
  )
  B.sciezka([['Menu', wyb + 0.02], ['Print', dru - 0.04], ['Sensors', sen - 0.04], ['Manual Calibration', rec - 0.04]], s8 - 0.1)
  B.dz('nasun', zaz + 0.2, 0.7)
  B.dz('uderzenie', zaz + 0.55, 0.5)
  B.dz('dzwignia', zab, 1)
  B.dz('uderzenie', zab, 0.5)
  B.dz('szum', eka - 0.1, 0.4)
  B.dz('klik', kal + 0.8, 0.6)

  // ═════ 8. Print › Print Quality › Label Type › Gap/Notch; w oknie światło staje w przerwie ═════
  const rod = T(8, 'rodzaj')
  const etk = T(8, 'etykiety')
  const prz = T(8, 'przerwami')
  const gap = T(8, 'gap')
  const s9 = S(9)
  const ZAL = s9 - 0.03 // zielone koło startuje z przerwy
  lotMenu(
    B,
    [
      { od: s8 + 0.02, e: { e: 'lista', karta: 2, nag: 'Print', poz: LISTA_JAKOSC({ etykieta: 'Continuous' }) }, tr: rod + 0.12, traf: 4, r: R_LISTA(4) },
      { od: rod + 0.42, e: (t) => ({ e: 'wybor', karta: 2, nag: 'Print', nazwa: 'Label Type', op: ['Continuous', 'Gap/Notch', 'Mark'], wyb: t < gap + 0.12 ? 0 : 1 }), tr: gap - 0.02, traf: 1, r: R_WYBOR(1) },
    ],
    s9 + 0.4,
    { krag: { p: [0, 60, 0], dl: 0.34 } }
  )
  const STAJE = prz + 0.4 // przerwa staje w świetle
  const O8: [number, number, number] = [1440, 600, 300]
  /** etykiety jadą nad światłem i zwalniają tak, że przerwa staje dokładnie w plamce */
  const pos8 = (t: number) => {
    const x = STAJE - t
    return posuwDla(0) + 10 * SKOK - (x <= 0 ? 0 : x < 0.5 ? 9 * x * x : 9 * (x - 0.25))
  }
  const zas8 = (t: number) => lerp(0.25, 1, d8(t))
  /** 0 = w świetle stoi przerwa, 1 = etykieta */
  const d8 = (t: number) => {
    const q = (((pos8(t) - posuwDla(0)) % SKOK) + SKOK) % SKOK
    return k(Math.min(q, SKOK - q), 0.05, 0.3, (v) => v)
  }
  const OKN = rod + 0.55
  /** kamera menu: gdy pojawia się okno, ekran przesuwa się w lewo i trochę maleje */
  const kam8 = (t: number): Kadr => {
    const w = k(t, OKN - 0.25, OKN + 0.45, IO)
    const d = 54 * lerp(1, 1.14, w)
    const c: V3 = [0, 60, 0]
    return wBok(lot(t, [{ t: s8, az: 7, el: 1, d, cel: c, fov: 28, dy: 0.05 }, { t: OKN + 1.4, az: -4, el: 1, d, cel: c, fov: 28, dy: 0.05 }, { t: s9, az: 1, el: 1, d, cel: c, fov: 28, dy: 0.05 }], { dryf: 0.5 }), -0.2 * w)
  }
  {
    const u = B.U[B.U.length - 1]
    const p0 = u.poza
    u.poza = (d, t) => ({ kadr: kam8(t), ust: p0(d, t).ust })
  }
  const kO8: Kl[] = [{ t: 0, az: 24, el: 50, d: 24, cel: swiatlo(X_OTW, 0, 0.4), fov: 28 }]
  okno(B, {
    od: OKN,
    doo: ZAL + 0.26,
    poza: (d, t) => {
      const c = lot(t, kO8, { dryf: 0 })
      odkryte(d)
      et(d, { posuw: pos8(t), druk: 'puste' })
      ustawCzujnik(d, { x: X_OTW, roz: ROZ, zas: zas8(t) })
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: miesz(TLO, ZIELONKAWE, k(t, STAJE - 0.1, STAJE + 0.1)) }) }
    },
    P: (t) => [O8[0], O8[1], O8[2] * k(t, OKN, OKN + 0.42, SPR)],
    widzi: (t) => k(t, STAJE - 0.12, STAJE + 0.06),
    opis: [['przerwa', STAJE + 0.02, ZAL + 0.04]],
  })
  /** punkt w przestrzeni, który w kadrze menu leży na ekranie w środku okna */
  const srodekOkna = (t: number): V3 => {
    const { poz, cel, fov = 28, dy = 0 } = kam8(t)
    const f = new THREE.Vector3(...cel).sub(new THREE.Vector3(...poz)).normalize()
    const pr = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize()
    const gr = new THREE.Vector3().crossVectors(pr, f)
    const h = Math.tan((fov * Math.PI) / 360) * 50
    const v = new THREE.Vector3(...poz).addScaledVector(f, 50).addScaledVector(pr, ((O8[0] - 960) / 540) * h).addScaledVector(gr, ((540 + dy * 1080 - O8[1]) / 540) * h)
    return [v.x, v.y, v.z]
  }
  B.sciezka([['Print', s8 + 0.14], ['Print Quality', s8 + 0.34], ['Label Type', rod - 0.02], ['Gap/Notch', gap - 0.02]], ZAL - 0.02)
  B.dz('druk', OKN + 0.1, 0.3, { dl: STAJE - OKN - 0.1 })
  B.dz('klik', STAJE, 0.7)
  B.dz('lampka', STAJE + 0.02, 0.6)

  // ═════ 9. Światło z przerwy zalewa kadr: GOTOWE ═════
  const MOC = s9 + 0.32
  const s10 = S(10)
  const cz10 = T(10, 'czujnik')
  const k9: Kl[] = [
    { t: ZAL, az: 16, el: 6, d: 122 * F, cel: [P, 25.6, 0], fov: 28 },
    { t: MOC + 0.2, az: 11, el: 6, d: 118 * F, cel: [P, 25.6, 0], fov: 28 },
    { t: s10 - 0.12, az: 4, el: 6, d: 114 * F, cel: [P, 25.6, 0], fov: 28 },
    { t: s10 + 0.34, az: -8, el: 5, d: 46, cel: [H.EKR[0] + 0.6, H.EKR[1] + 0.8, H.EKR[2]], fov: 27 },
    { t: cz10 + 0.3, az: 2, el: 4, d: 34, cel: [H.EKR[0], H.EKR[1] + 0.4, H.EKR[2]], fov: 27 },
  ]
  const s9w = haslo({ tx: 'GOTOWE', ref: lot(s10 - 0.6, k9, { dryf: 0 }), szer: 0.74 })
  const p9 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k9)
    if (t > s10 + 0.02) alarm(d)
    else zielona(d)
    const p = bieg(t, MOC + 0.1, s10 - 0.2, 12)
    d.barwiaca({ posuw: p, szer: KT })
    et(d, { posuw: p, wystaje: Math.min(13, 0.6 + p), ugiecie: 0.85 })
    s9w(d, c, oknoSlowa(t, MOC - 0.06, s10 - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.06, MOC + 0.18, OUT)) })
    return c
  }
  B.ujecie({ od: ZAL, krag: { p: srodekOkna, dl: 0.34 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } } })
  B.ujecie({ od: s10, krag: { p: H.EKR, dl: 0.32 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: czerwono({ ...cien(c), kluczSila: 1.9, niebo: 1.5, otoczenie: 0.5 }) } } })
  B.podpis('STATUS', H.LEDbok, T(9, 'świeci') - 0.1, s10 - 0.1, -250, 250)
  B.dz('lampka', ZAL + 0.04, 0.9)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', MOC + 0.1, 0.4, { dl: s10 - MOC - 0.3 })
  B.dz('lampka', s10 + 0.04, 0.9)

  // ═════ 10. Komunikat wraca: światło czujnika gaśnie; serwis ═════
  const usk = T(10, 'uszkodzony')
  const zgl = T(10, 'zgłoś')
  const k10: Kl[] = [
    { t: cz10 - 0.1, az: 38, el: 34, d: 26, cel: M(X_ET + 0.6, 26.6, 6.2), fov: 28 },
    { t: usk, az: 28, el: 38, d: 20, cel: M(X_ET + 0.3, 26.3, 6.2), fov: 28 },
    { t: zgl + 0.2, az: 24, el: 38, d: 18, cel: M(X_ET + 0.2, 26.2, 6.2), fov: 28 },
  ]
  B.ujecie({
    od: cz10 - 0.12,
    krag: { p: H.EKR, dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k10)
      odkryte(d)
      et(d)
      // światło słabnie, przygasa i gaśnie
      const g = (1 - 0.65 * k(t, usk + 0.02, usk + 0.16)) * (1 + 0.9 * k(t, usk + 0.18, usk + 0.28)) * (1 - k(t, usk + 0.34, usk + 0.56))
      ustawCzujnik(d, { x: X_ET, roz: ROZ, moc: clamp01(g), zas: 1 })
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: miesz(TLO, ROZOWE, k(t, usk, usk + 0.4)) }) }
    },
  })
  B.napis('czujnik może być uszkodzony', T(10, 'może') - 0.05, zgl - 0.2)
  B.dz('szum', cz10, 0.4)
  B.dz('lampka', usk + 0.08, 0.6)
  B.dz('klik', usk + 0.52, 0.7)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: swiatlo(X_ET) })
  return q
}

export const Zt610MediaOut = utworzFilm('ZT610', media)
export const Zt620MediaOut = utworzFilm('ZT620', media)
