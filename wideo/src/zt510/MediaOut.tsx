import React from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, bieg, czerwono, jasno, lot, type Kl } from '../zt231/Film'
import { boczna, prostokat, zaokr } from '../zt231/model'
import { MENU_Y, POZ_Y, type StanEkranu } from './ekrany'
import { CZERWONY, DROGA, EKR, EKR_Z, ET_X, G_CZ, KAL_X, R_NAP, R_PROW, SCIANA, SKOK, ZIELONY, naPanelu, tor, type Drukarka, type Rodzaj } from './model'
import { NAW_KAT, R_EK, ZIEL, bl, cien, haslo, lotMenu, miesz, oknoSlowa, otwarta, panel, przesunTasme, scenaKoncowa, trzymaj, utworzFilm, wBok, zalane, zamknij, type Budowa, type Koniec, type St, type Ujecie } from './Zestaw'

// „MEDIA OUT” na ZT510: etykiety są założone, a drukarka ich nie widzi.
// Motyw: oko górnego czujnika etykiet. Szuka etykiet i przesuwa się w bok po szczelinie, aż stanie nad nimi. Kadry z przodu i z góry;
// okrągłe okno pokazuje, co widzi oko (czerwony pierścień = nic, zielony = etykieta albo otwór). Okno otwiera się i zamyka w miejscu oka.
// Diody MEDIA OUT (s. 181 i 184): STATUS i SUPPLIES świecą stale na czerwono, ekran MEDIA OUT / LOAD MEDIA.

/** etykiety w tym filmie: podkład 5,6 cm (2 cale) — widać wolne miejsce obok nich, w którym stał czujnik */
export const SZ = 5.6
/** taśma barwiąca szersza od etykiet */
export const KT = 7.4
/** środek szczeliny czujnika [z] */
export const ZC = (G_CZ.z0 + G_CZ.z1) / 2
/** położenia czujnika w poprzek: obok etykiet, nad etykietami (i dokładnie nad otworem) */
export const X_OBOK = 7.0
export const X_NAD = ET_X + 2.8
const KR = ET_X + SZ // prawa krawędź etykiet

/** miejsce toru (cm od krawędzi odrywania), w którym etykiety mają z = z0 */
export const naTorze = (z0: number) => {
  for (let s = -DROGA; s < 0; s += 0.01) if (tor(s)[0] >= z0) return s
  return 0
}
export const S_OKO = naTorze(ZC)
/** posuw, przy którym pod okiem stoi przerwa (0) albo środek etykiety (0.5) */
export const posuwDla = (u: number) => ((S_OKO % SKOK) + SKOK) % SKOK + u * SKOK

type Czesci = {
  suw: THREE.Object3D
  sru: THREE.Object3D
  oko: THREE.Group
  mS: THREE.MeshBasicMaterial
  wiazka: THREE.Mesh
  mW: THREE.MeshBasicMaterial
  plama: THREE.Mesh
  mP: THREE.MeshBasicMaterial
  dol: THREE.Group
  mD: THREE.MeshBasicMaterial
}
const PAM = new WeakMap<Drukarka, Czesci>()
/** górny suwak ze śrubą i okiem, wiązka i dolna część czujnika (instrukcja s. 146–148); powstają raz */
export const czesci = (d: Drukarka): Czesci => {
  const z0 = PAM.get(d)
  if (z0) return z0
  const w = d.czujnik.children.filter((c) => Math.abs(c.position.z - ZC) < 0.01 && c.position.y > G_CZ.y1)
  if (w.length !== 2) throw new Error('MediaOut: model ma inny suwak górnego czujnika')
  const [suw, sru] = w
  const siatka = (g: THREE.BufferGeometry, m: THREE.Material, r: THREE.Object3D, cien = true) => {
    const s = new THREE.Mesh(g, m)
    s.castShadow = cien
    s.receiveShadow = true
    r.add(s)
    return s
  }
  const czarny = new THREE.MeshPhysicalMaterial({ color: '#15171A', roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.3, side: THREE.DoubleSide })
  const grafit = new THREE.MeshPhysicalMaterial({ color: '#4A5056', roughness: 0.5, clearcoat: 0.15, side: THREE.DoubleSide })
  const stal = new THREE.MeshStandardMaterial({ color: '#B4BABF', metalness: 0.85, roughness: 0.34, envMapIntensity: 1.5 })
  const swiec = () => new THREE.MeshBasicMaterial({ color: '#333333', toneMapped: false })
  // gniazdo w łbie śruby
  const gn = siatka(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 6), new THREE.MeshStandardMaterial({ color: '#0C0D0F', roughness: 0.8 }), d.czujnik, false)
  // oko: krótka tuleja z soczewką od spodu
  const oko = new THREE.Group()
  d.czujnik.add(oko)
  siatka(new THREE.CylinderGeometry(0.3, 0.34, 0.5, 40), czarny, oko).position.y = 0.3
  const mS = swiec()
  const socz = siatka(new THREE.SphereGeometry(0.25, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mS, oko, false)
  socz.scale.y = 0.7
  socz.position.y = 0.07
  // wiązka
  const mW = new THREE.MeshBasicMaterial({ color: CZERWONY, transparent: true, depthWrite: false, toneMapped: false })
  const wiazka = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1, 40, 1, true), mW)
  wiazka.renderOrder = 3
  d.czujnik.add(wiazka)
  const mP = new THREE.MeshBasicMaterial({ color: CZERWONY, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 })
  const plama = new THREE.Mesh(new THREE.CircleGeometry(0.34, 48), mP)
  plama.rotation.x = -Math.PI / 2
  plama.renderOrder = 4
  d.czujnik.add(plama)
  // dolna część: listwa pod torem etykiet, na niej wózek z dwoma trójkątnymi uszami (rysunek s. 148)
  const dol = new THREE.Group()
  d.g.add(dol)
  siatka(boczna(prostokat(3.0, 23.3, 6.2, 23.5, 0.08), SCIANA, 10.2, 0.03), grafit, dol)
  siatka(boczna(prostokat(3.0, 23.3, 3.15, 23.9, 0.05), SCIANA, 10.2, 0.03), grafit, dol)
  const woz = new THREE.Group()
  dol.add(woz)
  siatka(new RoundedBoxGeometry(2.6, 0.34, 1.5, 3, 0.08), czarny, woz).position.set(0, 23.72, ZC)
  for (const x of [-1.22, 1.1]) siatka(boczna(zaokr([[ZC - 0.75, 23.7, 0.04], [ZC + 0.75, 23.7, 0.04], [ZC + 0.75, 23.95, 0.08], [ZC - 0.3, 24.75, 0.12], [ZC - 0.75, 24.75, 0.1]]), x, x + 0.12, 0.02), czarny, woz)
  siatka(new THREE.CylinderGeometry(0.36, 0.4, 0.24, 40), grafit, woz).position.set(0, 24.0, ZC)
  const mD = swiec()
  siatka(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 40), mD, woz, false).position.set(0, 24.13, ZC)
  for (const x of [-0.85, 0.75]) siatka(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 20), stal, woz).position.set(x, 23.92, ZC + 0.4)
  const cz: Czesci = { suw, sru, oko, mS, wiazka, mW, plama, mP, dol, mD }
  PAM.set(d, cz)
  const [y0, y1] = [suw.position.y, sru.position.y]
  dol.userData.woz = woz
  sru.userData.gn = gn
  const wroc = () => {
    suw.position.set(ET_X + 3.2, y0, ZC)
    sru.position.set(ET_X + 3.2, y1, ZC)
    gn.position.set(ET_X + 3.2, y1 + 0.13, ZC)
    gn.visible = false
    oko.visible = wiazka.visible = plama.visible = dol.visible = false
  }
  d.poZeruj.push(wroc)
  wroc()
  return cz
}

export type StanCz = {
  /** położenie górnego czujnika w poprzek (cm) */
  x: number
  /** rozsunięcie suwaka: śruba, suwak i oko jedno nad drugim (0..1) */
  roz?: number
  /** światło 0..1 i czy oko widzi to, czego szuka (0..1: czerwone → zielone) */
  moc?: number
  widzi?: number
  /** dokąd dochodzi wiązka (y); domyślnie do etykiet albo do dolnej części */
  doY?: number
  /** położenie dolnej części; null = nie rysuj */
  dol?: number | null
  /** dolna część odbiera światło (0..1) */
  odbior?: number
}
/** ustawia czujnik etykiet; zwraca punkt oka */
export const ustawCzujnik = (d: Drukarka, q: StanCz): V3 => {
  const { x, roz = 0, moc = 0, widzi = 0, dol = null, odbior = 0 } = q
  const c = czesci(d)
  const [ys, yb] = [c.suw.position.y, c.sru.position.y]
  c.suw.position.set(x, ys + 1.9 * roz, ZC)
  c.sru.position.set(x, yb + 3.1 * roz, ZC)
  const gn = c.sru.userData.gn as THREE.Object3D
  gn.position.set(x, yb + 0.13 + 3.1 * roz, ZC)
  gn.visible = true
  const yo = G_CZ.y0 + 0.06 + 1.55 * roz
  c.oko.visible = true
  c.oko.position.set(x, yo, ZC)
  const kol = miesz(CZERWONY, ZIELONY, widzi)
  c.mS.color.set(kol).lerp(new THREE.Color('#FFFFFF'), 0.25).multiplyScalar(0.12 + 0.9 * moc)
  const nadEt = k(x, ET_X - 0.1, ET_X + 0.1, (v) => v) * (1 - k(x, KR - 0.1, KR + 0.1, (v) => v))
  const yE = tor(S_OKO)[1] + 0.02
  const yD = q.doY ?? (dol !== null && Math.abs(dol - x) < 0.6 ? 24.15 : 23.52)
  const y0 = q.doY ?? (nadEt > 0.5 ? yE : yD)
  c.wiazka.visible = moc > 0.01 && yo - y0 > 0.02
  c.wiazka.scale.y = Math.max(0.01, yo - y0)
  c.wiazka.position.set(x, (yo + y0) / 2, ZC)
  c.mW.color.set(kol)
  c.mW.opacity = 0.72 * moc
  c.plama.visible = moc > 0.01
  c.plama.position.set(x, y0 + 0.012, ZC)
  c.mP.color.set(kol).lerp(new THREE.Color('#FFFFFF'), 0.2).multiplyScalar(1.6)
  c.mP.opacity = 0.9 * moc
  c.dol.visible = dol !== null
  if (dol !== null) (c.dol.userData.woz as THREE.Object3D).position.x = dol
  c.mD.color.set(ZIELONY).lerp(new THREE.Color('#FFFFFF'), 0.25).multiplyScalar(0.1 + 0.95 * clamp01(odbior))
  return [x, yo, ZC]
}
/** jak bardzo oko stoi nad etykietą (0..1), przejście na krawędziach */
const nadEtykieta = (x: number) => k(x, ET_X - 0.16, ET_X + 0.16) * (1 - k(x, KR - 0.16, KR + 0.16))

const BRAK: StanEkranu = { e: 'kom', l: ['MEDIA OUT', 'LOAD MEDIA'] }
const GOTOWA: StanEkranu = { e: 'gotowa' }
const alarm = (d: Drukarka) => {
  panel(d, ['r', null, null, 'r', null])
  d.pokaz(BRAK)
}
const zielona = (d: Drukarka) => {
  panel(d, ['g', null, null, null, null])
  d.pokaz(GOTOWA)
}
/** części mechanizmu nad głowicą (górna rolka taśmy, szczotka): w przekroju z góry odjeżdżają razem z głowicą */
const GORNE = new WeakMap<Drukarka, THREE.Object3D[]>()
const gorne = (d: Drukarka) => {
  let g = GORNE.get(d)
  if (!g) {
    g = d.mech.children.filter((c) => {
      if (c === d.plyta || !(c instanceof THREE.Mesh || c instanceof THREE.LineSegments)) return false
      c.geometry.computeBoundingBox()
      return c.geometry.boundingBox!.min.y + c.position.y > 30.9
    })
    GORNE.set(d, g)
    d.poZeruj.push(() => g!.forEach((c) => (c.visible = true)))
  }
  return g
}
/** głowica, pręt, trzpienie, górna rolka i szczotka podniesione ponad kadr: widać tor etykiet i czujnik */
const odkryj = (d: Drukarka) => {
  d.odslon(1)
  for (const c of gorne(d)) c.visible = false
}

// ───────────────────────── okno „co widzi oko” ─────────────────────────

type Oko = {
  od: number
  doo: number
  krag?: Ujecie['krag']
  /** położenie oka w poprzek toru */
  x: (t: number) => number
  posuw: (t: number) => number
  rodzaj?: Rodzaj
  /** środek i promień okna na ekranie (px); promień ponad 1105 = cały kadr */
  P: (t: number) => [number, number, number]
  /** 0 = nic nie widzi (czerwony), 1 = widzi (zielony) */
  widzi: (t: number) => number
  /** punkt oka na ekranie głównego kadru (linia łącząca) albo null */
  nitka?: (t: number) => [number, number] | null
  opis?: [string, number, number][]
  /** od kiedy i do kiedy widać celownik */
  cel?: number
  celDo?: number
}
const PELNY = 1110
/** widok z oka w dół, na etykiety: okrągłe okno w kadrze (albo cały kadr) */
const okno = (B: Budowa, q: Oko) => {
  const kolo = (R: number) => `M${960 - R} 540A${R} ${R} 0 1 1 ${960 + R} 540A${R} ${R} 0 1 1 ${960 - R} 540Z`
  B.ujecie({
    od: q.od,
    doo: q.doo,
    krag: q.krag,
    sc: (t) => {
      const R = q.P(t)[2]
      return R >= PELNY - 1 ? null : R < 1.5 ? 'M0 0Z' : kolo(R)
    },
    styl: (t) => {
      const [x, y, R] = q.P(t)
      return R >= PELNY - 1 ? null : { transform: `translate(${(x - 960).toFixed(1)}px, ${(y - 540).toFixed(1)}px)` }
    },
    poza: (d, t) => {
      d.obudowa(false)
      d.czesci.sciana.visible = true
      odkryj(d)
      d.czujnik.visible = false
      d.prowadnica.visible = false
      const r = q.rodzaj ?? 'puste'
      d.etykiety({ posuw: q.posuw(t), wystaje: 0.6, druk: r, pusta: r, ugiecie: 0.8, szer: SZ })
      const K: Kl[] = [{ t: 0, az: 0, el: 89, d: 14, cel: [q.x(t), 25.3, ZC], fov: 28 }]
      return { kadr: lot(t, K, { dryf: 0 }), ust: jasno({ tlo: '#14181B', podloga: false, cienR: 12, cienCel: [2, 25, 5], klucz: [16, 44, 30], kluczSila: 1.9 }) }
    },
  })
  B.N.push({
    od: q.cel ?? q.od + 0.36,
    doo: q.celDo ?? q.doo,
    el: (t) => {
      const [x, y, R] = q.P(t)
      if (R < 3) return null
      const kol = miesz(CZERW, '#1FAF55', q.widzi(t))
      const n = q.nitka?.(t)
      const we = k(t, q.cel ?? q.od + 0.36, (q.cel ?? q.od + 0.36) + 0.2, OUT) * (q.celDo ? 1 - k(t, q.celDo - 0.14, q.celDo - 0.02) : 1)
      const dl = n ? Math.hypot(n[0] - x, n[1] - y) : 0
      return (
        <>
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            {n && dl > R + 20 && (
              <>
                <line x1={n[0]} y1={n[1]} x2={x + ((n[0] - x) * R) / dl} y2={y + ((n[1] - y) * R) / dl} stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" />
                <line x1={n[0]} y1={n[1]} x2={x + ((n[0] - x) * R) / dl} y2={y + ((n[1] - y) * R) / dl} stroke={kol} strokeWidth={5} strokeLinecap="round" />
              </>
            )}
            {R < PELNY - 1 && (
              <>
                <circle cx={x} cy={y} r={R + 7} fill="none" stroke="#FFFFFF" strokeWidth={24} />
                <circle cx={x} cy={y} r={R + 5} fill="none" stroke={kol} strokeWidth={14} />
              </>
            )}
            {R > 90 && (
              <>
                <circle cx={x} cy={y} r={lerp(90, 62, we)} fill={kol} fillOpacity={0.32 * we} stroke="#FFFFFF" strokeWidth={9} strokeOpacity={we} />
                <circle cx={x} cy={y} r={lerp(90, 62, we)} fill="none" stroke={kol} strokeWidth={6} strokeOpacity={we} />
              </>
            )}
          </svg>
          {(q.opis ?? []).map(([tx, a, b], i) => {
            const w = k(t, a, a + 0.2, OUT) * (1 - k(t, b - 0.12, b))
            return w > 0.01 ? (
              <div key={i} style={{ position: 'absolute', left: x, top: y + Math.min(R, 330) + 58, transform: `translate(-50%,-50%) scale(${lerp(0.85, 1, w)})`, opacity: w, background: kol, color: '#FFFFFF', borderRadius: 18, padding: '8px 28px 12px', fontSize: 50, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.1, whiteSpace: 'pre' }}>{tx}</div>
            ) : null
          })}
        </>
      )
    },
  })
}

const media = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED } = H
  const et = (d: Drukarka, o: Parameters<Drukarka['etykiety']>[0] = {}) => d.etykiety({ posuw: posuwDla(0.5), wystaje: 0.6, druk: 'druk', ugiecie: 0.8, szer: SZ, ...o })
  /** kadr, w którym wzrok oka jest na ekranie */
  const naKadrze = (K: Kl[], p: (t: number) => V3) => (t: number) => naEkran(lot(t, K), p(t)) as [number, number]

  // ═════ 1. Druk staje w pół etykiety: MEDIA OUT, a etykiety są w środku ═════
  const STOP = 0.5
  const ALARM = T(1, 'media') - 0.1
  const zal = T(1, 'a')
  const s2 = S(2)
  const k1: Kl[] = [
    { t: 0, az: 34, el: 16, d: 25, cel: [1.4, 25.6, 22], fov: 30 },
    { t: STOP, az: 24, el: 12, d: 28, cel: [1.0, 25.4, 22], fov: 30 },
    { t: 1.45, az: -8, el: 5, d: 58, cel: [-3.4, 28.6, 20], fov: 28 },
    { t: 1.95, az: -12, el: 5, d: 64, cel: [-3.2, 28.0, 18], fov: 28 },
    { t: ALARM + 0.1, az: -6, el: 6, d: 117, cel: [0, 24.5, 0], fov: 28 },
    { t: zal, az: -2, el: 6, d: 116, cel: [0, 24.5, 0], fov: 28 },
    { t: T(1, 'są') + 0.2, az: 40, el: 24, d: 82, cel: [4, 27, -4], fov: 28 },
    { t: s2 + 0.3, az: 52, el: 27, d: 66, cel: [4, 27, -8], fov: 28 },
  ]
  const s1 = haslo({ tx: 'MEDIA OUT', ref: lot(ALARM + 0.35, k1, { dryf: 0 }), szer: 0.8, gora: 40.8 })
  const ZAP = 1.2 // diody i ekran zmieniają się, gdy kamera stoi przy panelu
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k1)
    d.otworz(k(t, zal - 0.06, zal + 0.62, IOQ))
    d.barwiaca({ szer: KT, posuw: bieg(t, -0.3, STOP - 0.05, 20) })
    const p = bieg(t, -0.3, STOP - 0.05, 20)
    et(d, { posuw: p, wystaje: Math.min(9.4, -0.2 + p), ugiecie: lerp(0.55, 0.95, k(t, STOP - 0.05, STOP + 0.5, OUT)) - 0.14 * drga(t, STOP, 5, 6) })
    if (t < ZAP) zielona(d)
    else alarm(d)
    s1(d, c, oknoSlowa(t, ALARM + 0.3, zal + 0.08), '#FFFFFF', { dy: -0.9 * (1 - k(t, ALARM + 0.3, ALARM + 0.56, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: ALARM, krag: { p: H.EKR, dl: 0.32 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: czerwono(cien(c)) } } })
  B.podpis('etykiety są', [ET_X + SZ, 29.4, -11.6], T(1, 'etykiety') + 0.3, s2 - 0.06, 290, -230)
  B.dz('druk', 0, 0.5, { dl: 0.5 })
  B.dz('klik', STOP, 0.8)
  B.dz('szum', 0.9, 0.4)
  B.dz('lampka', ZAP, 0.9)
  B.dz('lampka', ALARM, 0.7)
  B.dz('uderzenie', ALARM + 0.3, 1)
  B.dz('pokrywa', zal + 0.05, 0.6)

  // ═════ 2. Oczami czujnika: pod okiem pusto, etykiety leżą obok. Potem druga przyczyna: etykiety idą nad czujnikiem ═════
  const zwy = T(2, 'zwykle')
  const czu = T(2, 'czujnik')
  const obok = T(2, 'obok')
  const alb = T(2, 'albo')
  const zla = T(2, 'złą')
  const s3 = S(3)
  const ZW = zwy - 0.42 // okno zaczyna się zwężać
  const szuka = (t: number) => {
    const T0 = [s2 - 0.1, s2 + 0.7, zwy - 0.3, czu + 0.2, obok + 0.1]
    const X0 = [8.8, 5.95, 7.9, 6.3, X_OBOK]
    let i = 0
    while (i < T0.length - 1 && t >= T0[i + 1]) i++
    return i === T0.length - 1 ? X0[i] : lerp(X0[i], X0[i + 1], k(t, T0[i], T0[i + 1]))
  }
  const k2: Kl[] = [
    { t: ZW, az: 2, el: 40, d: 27, cel: [4.6, 25.6, 4.8], fov: 28 },
    { t: czu + 0.1, az: 9, el: 24, d: 26, cel: [4.4, 25.7, 4.8], fov: 28 },
    { t: alb + 0.3, az: 12, el: 20, d: 24, cel: [4.6, 25.5, 4.8], fov: 28 },
  ]
  const PC2: [number, number, number] = [392, 640, 200]
  const oko2 = naKadrze(k2, (t) => [szuka(t), 26.6, ZC])
  const ZAMK2 = alb - 0.3
  okno(B, {
    od: s2,
    doo: ZAMK2 + 0.3,
    krag: { p: [2, 26, 3], dl: 0.36 },
    x: szuka,
    posuw: () => posuwDla(0.62),
    P: (t) => {
      const a = k(t, ZW, ZW + 0.6, IOQ)
      const z = k(t, ZAMK2, ZAMK2 + 0.26, IN)
      const n = oko2(t)
      return [lerp(lerp(960, PC2[0], a), n[0], z), lerp(lerp(540, PC2[1], a), n[1], z), lerp(PELNY, PC2[2], a) * (1 - z)]
    },
    widzi: () => 0,
    nitka: (t) => (t > ZW + 0.5 ? oko2(t) : null),
    opis: [['czujnik nic nie widzi', T(2, 'widzi') - 0.05, ZAMK2]],
  })
  const wnetrze = (d: Drukarka) => {
    d.otworz(1)
    otwarta(d, 1)
    odkryj(d)
  }
  B.ujecie({
    od: ZW - 0.02,
    poza: (d, t) => {
      const c = lot(t, k2)
      wnetrze(d)
      et(d, { posuw: posuwDla(0.62) })
      ustawCzujnik(d, { x: szuka(t), moc: 1, widzi: 0, dol: X_OBOK, odbior: 0 })
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: '#F3DAD7' }) }
    },
  })
  // okno musi leżeć nad swoim kadrem
  B.U.push(B.U.splice(B.U.length - 2, 1)[0])
  B.napis('czujnik obok etykiet', obok - 0.25, alb - 0.06)
  const k2b: Kl[] = [
    { t: alb, az: 26, el: 50, d: 44, cel: [3.2, 26.4, -2], fov: 28 },
    { t: zla, az: 14, el: 40, d: 31, cel: [3.4, 26.2, 2.8], fov: 28 },
    { t: s3 + 0.3, az: 8, el: 34, d: 27, cel: [3.6, 26.0, 4.6], fov: 28 },
  ]
  B.ujecie({
    od: alb - 0.04,
    krag: { p: [X_OBOK, 26.4, ZC], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k2b)
      wnetrze(d)
      et(d, { posuw: 7 * (t - alb), wystaje: 0.6, gora: 1 })
      ustawCzujnik(d, { x: X_OBOK, moc: 1, widzi: 0, dol: X_OBOK })
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: '#F3DAD7' }) }
    },
  })
  B.napis('etykiety idą nad czujnikiem', zla - 0.3, s3 - 0.08)
  B.dz('szum', s2, 0.4)
  B.dz('lampka', s2 + 0.36, 0.6)
  B.dz('wysun', ZW + 0.3, 0.5)
  B.dz('nasun', obok + 0.1, 0.5)
  B.dz('szum', alb, 0.45)
  B.dz('wysun', zla, 0.5)

  // ═════ 3. Pokrywa, dźwignia, taśma barwiąca na zewnątrz ═════
  const pdn = T(3, 'podnieś')
  const obr = T(3, 'obróć')
  const wyj = T(3, 'wyjmij')
  const s4 = S(4)
  const k3: Kl[] = [
    { t: s3, az: 14, el: 16, d: 104, cel: [1, 24, 0], fov: 28 },
    { t: pdn + 0.6, az: 26, el: 24, d: 92, cel: [2, 27, 0], fov: 28 },
    { t: obr + 0.5, az: 46, el: 20, d: 56, cel: [7, 31, 9], fov: 28 },
    { t: wyj, az: 42, el: 24, d: 62, cel: [6, 31, 4], fov: 28 },
    { t: s4, az: 32, el: 32, d: 66, cel: [5, 29, 2], fov: 28 },
  ]
  B.ujecie({
    od: s3,
    krag: { p: [2, 26.4, ZC], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3)
      d.otworz(k(t, pdn - 0.04, pdn + 0.62, IOQ))
      const o = k(t, obr + 0.02, obr + 0.72, IO)
      otwarta(d, o)
      const w = k(t, wyj + 0.12, wyj + 1.15, IN)
      if (w < 1) {
        d.barwiaca({ kat: NAW_KAT * o, szer: KT })
        przesunTasme(d, 50 * w)
      }
      et(d, { gora: 1 })
      ustawCzujnik(d, { x: X_OBOK })
      alarm(d)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.napis('dźwignia do góry', obr - 0.05, wyj - 0.1)
  B.napis('wyjmij taśmę barwiącą', wyj - 0.05, s4 - 0.1)
  B.dz('pokrywa', pdn + 0.12, 0.8)
  B.dz('dzwignia', obr + 0.42, 0.9)
  B.dz('nasun', wyj + 0.5, 0.7)
  B.dz('wysun', wyj + 0.75, 0.5)

  // ═════ 4. Koniec etykiet idzie dołem: pod rolką napinacza, pod rolką prowadzącą, pod górnym czujnikiem ═════
  const pro = T(4, 'prowadź')
  const r1 = T(4, 'rolką', 1)
  const r2 = T(4, 'rolką', 2)
  const gcz = T(4, 'górnym')
  const s5 = S(5)
  const TR: [number, number][] = [[s4, naTorze(-6.4)], [pro - 0.1, naTorze(-6.0)], [r1 + 0.1, naTorze(R_NAP.z - 0.2)], [r1 + 0.5, naTorze(0.9)], [r2 + 0.1, naTorze(R_PROW.z)], [r2 + 0.6, naTorze(3.0)], [gcz + 0.1, naTorze(ZC)], [gcz + 0.55, naTorze(7.6)], [s5 + 0.2, naTorze(15)]]
  const surowy = (t: number) => {
    let i = 0
    while (i < TR.length - 2 && t >= TR[i + 1][0]) i++
    return lerp(TR[i][1], TR[i + 1][1], clamp01((t - TR[i][0]) / (TR[i + 1][0] - TR[i][0])))
  }
  const czolo = (t: number) => [-4, -3, -2, -1, 0, 1, 2, 3, 4].reduce((a, i) => a + surowy(t + i * 0.03), 0) / 9
  const k4: Kl[] = [
    { t: s4, az: 108, el: 38, d: 42, cel: [3, 27.2, -6], fov: 28 },
    { t: r1, az: 98, el: 38, d: 30, cel: [3.4, 25.8, -1.8], fov: 28 },
    { t: r2, az: 66, el: 41, d: 28, cel: [3.4, 25.6, 1], fov: 28 },
    { t: gcz, az: 30, el: 42, d: 27, cel: [3.6, 25.6, 4], fov: 28 },
    { t: s5 + 0.3, az: 12, el: 36, d: 26, cel: [4.2, 25.8, 5.4], fov: 28 },
  ]
  B.ujecie({
    od: s4,
    krag: { p: [2, 28, -6], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4)
      wnetrze(d)
      const cz = czolo(t)
      et(d, { posuw: cz + 40 })
      d.wydruk.g.visible = false
      d.tasma.ustaw(-DROGA - 0.6, cz, (s) => tor(s, 0.8), ET_X, cz + 40, 'puste', SZ)
      d.prowadnica.position.x += 2.4
      ustawCzujnik(d, { x: X_OBOK, dol: X_OBOK })
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.napis('etykiety dołem', pro - 0.05, r1 - 0.12)
  B.podpis('rolka napinacza', [6.4, R_NAP.y + 0.5, R_NAP.z - 0.3], r1 - 0.05, r2 - 0.12, 260, 230)
  B.podpis('rolka prowadząca', [7.0, R_PROW.y + 0.45, R_PROW.z], r2 - 0.05, gcz - 0.12, 320, 190)
  B.podpis('górny czujnik', [X_OBOK, 26.7, ZC], gcz - 0.05, s5 - 0.1, 260, -210)
  B.dz('szum', s4, 0.4)
  for (const a of [r1, r2, gcz]) B.dz('wysun', a + 0.1, 0.55)
  B.dz('klik', gcz + 0.15, 0.5)

  // ═════ 5. Śruba, pod nią oko; czujnik jedzie szczeliną nad etykiety ═════
  const srb = T(5, 'śruby')
  const psz = T(5, 'przesuń')
  const nad = T(5, 'nad')
  const s6 = S(6)
  const RUSZ = psz + 0.06
  const STOI = nad + 0.06
  const x5 = (t: number) => lerp(X_OBOK, X_NAD, k(t, RUSZ, STOI))
  /** chwila, w której oko mija krawędź etykiet */
  const KRAW = (() => { let t = RUSZ; while (x5(t) > KR) t += 0.005; return t })()
  /** gdy oko już widzi etykiety, przejeżdżają pod nim */
  const pos5 = (t: number) => posuwDla(0.5) + SKOK * k(t, STOI + 0.1, s6 + 0.1)
  const roz5 = (t: number) => k(t, T(5, 'oko') + 0.02, T(5, 'oko') + 0.6, OUT) * (1 - k(t, psz - 0.42, psz - 0.06, IN))
  const k5: Kl[] = [
    { t: s5, az: 14, el: 32, d: 25, cel: [5.6, 26.6, 4.8], fov: 28 },
    { t: srb, az: 6, el: 25, d: 21, cel: [6.0, 27.0, 4.8], fov: 28 },
    { t: psz, az: 6, el: 26, d: 24, cel: [4.6, 25.9, 4.8], fov: 28 },
    { t: STOI, az: 9, el: 29, d: 26, cel: [3.2, 25.8, 4.8], fov: 28 },
    { t: s6 + 0.3, az: 10, el: 30, d: 25, cel: [3.0, 25.8, 4.8], fov: 28 },
  ]
  const PC5: [number, number, number] = [1500, 660, 220]
  const oko5 = naKadrze(k5, (t) => [x5(t), 26.6, ZC])
  const OTW5 = psz - 0.12
  B.ujecie({
    od: s5,
    krag: { p: [X_OBOK, 26.5, ZC], dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k5)
      wnetrze(d)
      et(d, { posuw: pos5(t) })
      const x = x5(t)
      ustawCzujnik(d, { x, roz: roz5(t), moc: k(t, s5 + 0.3, s5 + 0.6), widzi: nadEtykieta(x), dol: X_OBOK })
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: miesz('#F3DAD7', '#D6EBDC', nadEtykieta(x)) }) }
    },
  })
  const okienko = (q: { od: number; doo: number; x: (t: number) => number; widzi: (t: number) => number; P: [number, number, number]; nitka: (t: number) => [number, number]; posuw: (t: number) => number; rodzaj?: Rodzaj; opis?: [string, number, number][]; duzy?: [number, number] }) =>
    okno(B, {
      ...q,
      cel: q.od,
      celDo: q.duzy ? q.doo - 0.38 : undefined,
      P: (t) => {
        const a = k(t, q.od, q.od + 0.34, SPR)
        const z = q.duzy ? 0 : k(t, q.doo - 0.28, q.doo - 0.02, IN)
        const w = q.duzy ? k(t, q.duzy[0], q.duzy[1], IOQ) : 0
        const n = q.nitka(t)
        const o = clamp01(a) * (1 - z)
        return [lerp(lerp(n[0], q.P[0], o), 960, w), lerp(lerp(n[1], q.P[1], o), 540, w), lerp(q.P[2] * a * (1 - z), PELNY, w)]
      },
    })
  okienko({ od: OTW5, doo: s6 - 0.02, x: x5, widzi: (t) => nadEtykieta(x5(t)), P: PC5, nitka: oko5, posuw: pos5, opis: [['pusto', OTW5 + 0.3, KRAW - 0.04], ['widzi etykietę', KRAW + 0.1, s6 - 0.3]] })
  B.podpis('oko', (t) => [X_OBOK, G_CZ.y0 + 0.2 + 1.55 * roz5(t), ZC], T(5, 'oko') + 0.35, psz - 0.44, -330, 60)
  B.podpis('śruba', (t) => [X_OBOK, G_CZ.y1 + 0.55 + 3.1 * roz5(t), ZC], T(5, 'pod') + 0.1, psz - 0.44, -330, -110)
  B.napis('przesuń czujnik nad etykiety', psz - 0.02, s6 - 0.12)
  B.dz('powietrze', T(5, 'oko') + 0.1, 0.5)
  B.dz('lampka', s5 + 0.4, 0.6)
  B.dz('klik', psz - 0.06, 0.8)
  B.dz('nasun', (RUSZ + STOI) / 2, 0.8)
  B.dz('lampka', STOI - 0.35, 0.9)
  B.dz('klik', STOI, 0.8)

  // ═════ 6. Etykiety z otworem: oko trafia w otwór, potem dolna część podjeżdża pod górną ═════
  const otw = T(6, 'otworem', 1)
  const ust = T(6, 'ustaw')
  const dok = T(6, 'dokładnie')
  const dol = T(6, 'dolną')
  const pr6 = T(6, 'przesuń')
  const gor = T(6, 'górną')
  const s7 = S(7)
  const X6 = 0.1
  const TRAF = T(6, 'nad') + 0.02
  const x6 = (t: number) => lerp(X6, X_NAD, k(t, ust + 0.12, TRAF))
  const wOtworze = (t: number) => k(x6(t), X_NAD - 0.34, X_NAD - 0.08)
  const k6: Kl[] = [
    { t: s6, az: 10, el: 38, d: 28, cel: [2.4, 25.8, 5.4], fov: 28 },
    { t: ust, az: 6, el: 34, d: 24, cel: [2.2, 25.8, 5], fov: 28 },
    { t: dol + 0.1, az: 4, el: 32, d: 22, cel: [2.0, 25.8, 4.8], fov: 28 },
  ]
  const oko6 = naKadrze(k6, (t) => [x6(t), 26.6, ZC])
  /** nowe etykiety wjeżdżają i stają tak, że otwór leży dokładnie pod czujnikiem */
  const pos6 = (t: number) => posuwDla(0) + 2 * SKOK * k(t, s6 - 0.1, otw + 0.3, OUT)
  B.ujecie({
    od: s6,
    krag: { p: [X_NAD, 26, ZC], dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k6)
      wnetrze(d)
      et(d, { posuw: pos6(t), druk: 'otwor', pusta: 'otwor' })
      ustawCzujnik(d, { x: x6(t), moc: 1, widzi: wOtworze(t), dol: X_OBOK })
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: miesz(TLO, '#D6EBDC', wOtworze(t)) }) }
    },
  })
  const DUZY = dol - 0.62
  okienko({ od: s6 + 0.42, doo: dol + 0.4, x: x6, widzi: wOtworze, P: [1480, 640, 230], nitka: oko6, posuw: pos6, rodzaj: 'otwor', opis: [['obok otworu', s6 + 0.75, dok + 0.1], ['oko nad otworem', TRAF - 0.08, dol + 0.02]], duzy: [DUZY - 0.1, DUZY + 0.42] })
  // przez otwór na dół: wiązka przechodzi przez etykietę, dolna część jedzie pod nią
  const DOJ = gor + 0.1
  const xD = (t: number) => lerp(X_OBOK - 0.4, X_NAD, k(t, pr6 - 0.1, DOJ))
  const k6b: Kl[] = [
    { t: dol - 0.1, az: 6, el: -3, d: 13, cel: [2.4, 24.4, ZC], fov: 28 },
    { t: pr6, az: 12, el: -6, d: 18, cel: [3.4, 24.4, ZC], fov: 28 },
    { t: s7 + 0.3, az: 14, el: -5, d: 15, cel: [2.4, 24.5, ZC], fov: 28 },
  ]
  B.ujecie({
    od: dol + 0.02,
    krag: { p: [X_NAD, 25.3, ZC], dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k6b)
      wnetrze(d)
      d.obudowa(false)
      d.czesci.sciana.visible = true
      et(d, { posuw: posuwDla(0), druk: 'otwor', pusta: 'otwor' })
      const o = k(xD(t), X_NAD + 0.45, X_NAD + 0.15)
      d.tasma.barwa(1.35)
      d.wydruk.barwa(1.35)
      ustawCzujnik(d, { x: X_NAD, moc: 1, widzi: 1, dol: xD(t), doY: lerp(23.52, 24.15, o), odbior: o })
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, niebo: 1.9, otoczenie: 0.75, klucz: [20, 20, 40], tlo: miesz(TLO, '#D6EBDC', o) }) }
    },
  })
  B.napis('etykiety z otworem', otw - 0.1, ust - 0.1)
  B.napis('dolna część pod górną', dol + 0.35, s7 - 0.12)
  B.dz('druk', s6 + 0.05, 0.4, { dl: 0.7 })
  B.dz('nasun', (ust + TRAF) / 2 + 0.1, 0.7)
  B.dz('lampka', TRAF - 0.1, 0.9)
  B.dz('klik', TRAF, 0.8)
  B.dz('wysun', DUZY + 0.2, 0.6)
  B.dz('nasun', pr6 + 0.2, 0.8)
  B.dz('klik', DOJ, 0.9)
  B.dz('lampka', DOJ + 0.02, 0.8)

  // ═════ 7. Taśma na miejsce, dźwignia w dół, PAUSE + CANCEL przez 2 s ═════
  const tas = T(7, 'załóż')
  const opu = T(7, 'opuść')
  const zab = T(7, 'dźwignię') + 0.42
  const prz = T(7, 'przytrzymaj')
  const HOLD = T(7, 'pauzy') + 0.12
  const PUSC = HOLD + 2
  const s8 = S(8)
  const k7a: Kl[] = [
    { t: s7, az: 36, el: 30, d: 66, cel: [5, 29, 3], fov: 28 },
    { t: opu, az: 44, el: 20, d: 54, cel: [7, 30.6, 8], fov: 28 },
    { t: prz, az: 38, el: 15, d: 60, cel: [5, 29.6, 10], fov: 28 },
  ]
  B.ujecie({
    od: s7,
    krag: { p: [X_NAD, 24.6, ZC], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7a)
      d.otworz(1)
      const kat = t < opu ? 1 : zamknij(d, t, opu, zab)
      if (t < opu) otwarta(d, 1)
      d.barwiaca({ kat: NAW_KAT * kat, szer: KT })
      przesunTasme(d, 40 * (1 - k(t, s7 + 0.1, tas + 0.62, OUT)))
      et(d)
      ustawCzujnik(d, { x: X_NAD })
      alarm(d)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  const DWI = T(7, 'dwie')
  const RUS = T(7, 'ruszy')
  const k7: Kl[] = [
    { t: prz - 0.1, az: -16, el: 5, d: 76, cel: [-5.6, 30, 24], fov: 27 },
    { t: HOLD, az: -7, el: 4, d: 60, cel: [-6.2, 30.2, 24], fov: 27 },
    { t: PUSC, az: 3, el: 4, d: 55, cel: [-6.8, 30.2, 24], fov: 27 },
    { t: s8 + 0.1, az: 2, el: 3, d: 34, cel: naPanelu(EKR.x + 0.2, EKR.y - 1.6, EKR_Z), fov: 27 },
  ]
  B.ujecie({
    od: prz - 0.06,
    krag: { p: H.EKR, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7)
      if (t < PUSC + 0.05) alarm(d)
      else {
        const raz = t < PUSC + 0.55
        const st: St[] = [raz ? 'y' : null, bl(t - PUSC - 0.55) > 0.5 ? 'y' : null, null, raz ? 'y' : null, null]
        panel(d, st)
        d.pokaz(t < PUSC + 0.2 ? BRAK : { e: 'kom', l: ['LOAD BACKING', 'REMOVE RIBBON'] })
      }
      for (const i of [0, 2]) d.wcisnij(i, trzymaj(t, HOLD, PUSC))
      d.barwiaca({ szer: KT })
      et(d)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  for (const i of [0, 2]) B.R.push({ i, od: HOLD, doo: PUSC })
  B.napis('załóż taśmę', tas - 0.1, opu - 0.12)
  B.napis('dźwignia w dół', opu - 0.05, prz - 0.12)
  B.napis('PAUSE + CANCEL', HOLD - 0.35, DWI - 0.1)
  B.napis('2 sekundy', DWI - 0.05, RUS - 0.1)
  B.napis('kalibracja', RUS - 0.05, s8 - 0.1)
  B.dz('nasun', tas + 0.2, 0.7)
  B.dz('uderzenie', tas + 0.55, 0.5)
  B.dz('dzwignia', zab, 1)
  B.dz('uderzenie', zab, 0.5)
  B.dz('szum', prz, 0.4)
  B.dz('guziki', HOLD, 0.9)
  B.dz('klik', PUSC, 0.8)
  B.dz('lampka', PUSC + 0.05, 0.8)

  // ═════ 8. SETTINGS › MEDIA TYPE › GAP/NOTCH; obok pasek etykiet: oko staje na przerwie ═════
  const usw = T(8, 'ustawieniach')
  const rod = T(8, 'rodzaj')
  const prw = T(8, 'przerwami')
  const gap = T(8, 'gap')
  const s9 = S(9)
  const ZAL = s9 - 0.32 // zielone koło startuje z przerwy
  lotMenu(
    B,
    [
      { od: s8 + 0.02, e: { e: 'menu', wyb: 0 }, tr: usw + 0.1, traf: true, r: R_EK(MENU_Y[0]) },
      { od: rod - 0.1, e: (t) => ({ e: 'pozycja', naz: 'MEDIA TYPE', war: t < gap - 0.02 ? 'CONTINUOUS' : 'GAP/NOTCH' }), tr: gap - 0.02, traf: true, r: R_EK(POZ_Y) },
    ],
    s9 + 0.2,
    { krag: { p: H.EKR, dl: 0.34 } }
  )
  const STAJE = prw + 0.32 // przerwa staje pod okiem
  const O8: [number, number, number] = [1470, 610, 300]
  /** etykiety jadą pod okiem i zwalniają tak, że przerwa staje dokładnie w celowniku */
  const pos8 = (t: number) => {
    const x = STAJE - t
    return posuwDla(0) + 10 * SKOK - (x <= 0 ? 0 : x < 0.5 ? 9 * x * x : 9 * (x - 0.25))
  }
  /** kamera menu: gdy pojawia się okno, ekran przesuwa się w lewo i trochę maleje */
  const kam8 = (t: number): Kadr => {
    const w = k(t, rod - 0.2, rod + 0.45, IO)
    const d = 54 * lerp(1, 1.16, w)
    const c: V3 = [0, 60, 0]
    return wBok(lot(t, [{ t: s8, az: 7, el: 1, d, cel: c, fov: 28, dy: 0.05 }, { t: rod + 1.4, az: -4, el: 1, d, cel: c, fov: 28, dy: 0.05 }, { t: s9, az: 1, el: 1, d, cel: c, fov: 28, dy: 0.05 }], { dryf: 0.5 }), -0.2 * w)
  }
  {
    const u = B.U[B.U.length - 1]
    const p0 = u.poza
    u.poza = (d, t) => ({ kadr: kam8(t), ust: p0(d, t).ust })
  }
  okno(B, {
    od: rod + 0.08,
    doo: s9 + 0.1,
    celDo: ZAL + 0.02,
    cel: rod + 0.08,
    x: () => X_NAD,
    posuw: pos8,
    P: (t) => [O8[0], O8[1], O8[2] * k(t, rod + 0.08, rod + 0.5, SPR)],
    widzi: (t) => k(t, STAJE - 0.12, STAJE + 0.06),
    opis: [['przerwa', STAJE + 0.02, ZAL - 0.04]],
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
  B.sciezka([['SETTINGS', usw - 0.1], ['MEDIA TYPE', rod], ['GAP/NOTCH', gap - 0.02]], ZAL - 0.04)
  B.dz('druk', rod + 0.1, 0.3, { dl: STAJE - rod - 0.1 })
  B.dz('klik', STAJE, 0.7)
  B.dz('lampka', STAJE + 0.02, 0.6)

  // ═════ 9. Zielone zalanie i GOTOWE na mocnym wejściu muzyki (45,5 s) ═════
  const MOC = s9
  const s10 = S(10)
  const k9: Kl[] = [
    { t: ZAL, az: 16, el: 6, d: 122, cel: [0, 25.6, 0], fov: 28 },
    { t: MOC + 0.2, az: 11, el: 6, d: 118, cel: [0, 25.6, 0], fov: 28 },
    { t: s10 - 0.12, az: 3, el: 6, d: 114, cel: [0, 25.6, 0], fov: 28 },
    { t: s10 + 0.36, az: -8, el: 4, d: 34, cel: naPanelu(EKR.x + 0.5, EKR.y - 1.4, EKR_Z), fov: 27 },
    { t: S(10) + 1.6, az: 0, el: 4, d: 26, cel: naPanelu(EKR.x + 0.5, EKR.y - 1.6, EKR_Z), fov: 27 },
  ]
  const s9w = haslo({ tx: 'GOTOWE', ref: lot(s10 - 0.6, k9, { dryf: 0 }), szer: 0.74, gora: 40.8 })
  const p9 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k9)
    if (t > s10 + 0.02) alarm(d)
    else zielona(d)
    const p = bieg(t, MOC + 0.1, s10 - 0.2, 11)
    d.barwiaca({ posuw: p, szer: KT })
    et(d, { posuw: p, wystaje: Math.min(14, 0.6 + p), ugiecie: 0.85 })
    s9w(d, c, oknoSlowa(t, MOC - 0.02, s10 - 0.04), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.02, MOC + 0.22, OUT)) })
    return c
  }
  B.ujecie({ od: ZAL, krag: { p: srodekOkna, dl: 0.32 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } } })
  B.ujecie({ od: s10, krag: { p: H.EKR, dl: 0.32 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: czerwono({ ...cien(c), kluczSila: 1.9, niebo: 1.5, otoczenie: 0.5 }) } } })
  B.podpis('STATUS', [LED(0)[0] - 0.75, LED(0)[1], LED(0)[2]], T(9, 'status'), s10 - 0.1, -300, 190)
  B.dz('lampka', ZAL + 0.02, 0.9)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', MOC + 0.1, 0.4, { dl: s10 - MOC - 0.3 })
  B.dz('lampka', s10 + 0.04, 0.9)

  // ═════ 10. Komunikat wraca: oko gaśnie; serwis ═════
  const cz10 = T(10, 'czujnik')
  const usk = T(10, 'uszkodzony')
  const zgl = T(10, 'zgłoś')
  const k10: Kl[] = [
    { t: cz10 - 0.1, az: 16, el: 30, d: 27, cel: [2.6, 27.0, 4.8], fov: 28 },
    { t: usk, az: 8, el: 25, d: 21, cel: [2.2, 27.7, 4.8], fov: 28 },
    { t: zgl + 0.2, az: 4, el: 24, d: 19, cel: [2.0, 27.8, 4.8], fov: 28 },
  ]
  B.ujecie({
    od: cz10 - 0.12,
    krag: { p: H.EKR, dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k10)
      wnetrze(d)
      et(d)
      // światło słabnie, przygasa i gaśnie
      const g = (1 - 0.65 * k(t, usk + 0.05, usk + 0.2)) * (1 + 0.9 * k(t, usk + 0.2, usk + 0.3)) * (1 - k(t, usk + 0.36, usk + 0.6))
      ustawCzujnik(d, { x: X_NAD, roz: k(t, cz10 - 0.05, cz10 + 0.5, OUT), moc: clamp01(g), widzi: 1 - k(t, usk + 0.02, usk + 0.2) })
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: miesz(TLO, '#F3DAD7', k(t, usk, usk + 0.4)) }) }
    },
  })
  B.napis('czujnik może być uszkodzony', T(10, 'może') - 0.05, zgl - 0.2)
  B.dz('powietrze', cz10, 0.5)
  B.dz('lampka', usk + 0.1, 0.6)
  B.dz('klik', usk + 0.55, 0.7)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: [X_NAD, 27.2, ZC], F: 1.15, przes: [-3.4, 5, 0] })
  return q
}

export const Zt510MediaOut = utworzFilm('ZT510', media)
