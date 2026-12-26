import React from 'react'
import * as THREE from 'three'
import type { Kadr, V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, bieg, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { SZER, type DrukarkaFilm } from './film'
import { CZERWONY, ZIELONY } from './model'
import { WN } from '../zd220/wnetrze'
import { ZIEL, Zakaz, bezEtykiety, bry, czujnikNa, czyscCzujnik, haslo, kl, miesz, nadCzujnikiem, nazwaNaStart, oknoSlowa, otworzKlape, pktTasmy, scenaKoncowa, stan, swiatlo, trzymaj, uniesTasme, utworzFilm, zalane, zamknijKlape, znaczniki, type Budowa, type Koniec } from './Zestaw'

// „Media Out”, chociaż rolka jest w środku (ZD620d, ZD620t, ZD621d, ZD621t).
// Motyw: słup światła z małego żółtego czujnika pod etykietami. Obok miejsca albo przez kurz: czerwony; trafia dobrze: zielony.
// Ten sam kolor mają diody i ekran drukarki, a na końcu światło uszkodzonego czujnika gaśnie.
// Instrukcja ZD621/ZD620: „Media Out Condition”, „Adjusting the Movable Sensor”, „SmartCal” (PAUSE + CANCEL przez 2 sekundy).

// ───────────────────────── kurz na okienku czujnika ─────────────────────────

const KURZ = new WeakMap<DrukarkaFilm, THREE.Mesh>()
/** warstwa kurzu na żółtym suwaku; x = cm od osi, ile 0..1 */
const kurz = (d: DrukarkaFilm, p: V3, ile: number) => {
  let m = KURZ.get(d)
  if (!m) {
    const c = plotno(512, 384)
    const g = c.getContext('2d')!
    let l = 17
    const los = () => (l = (l * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 900; i++) {
      const [x, y] = [256 + (los() + los() - 1) * 230, 192 + (los() + los() - 1) * 165]
      const r = 3 + 15 * los() ** 3
      const q = g.createRadialGradient(x, y, 0, x, y, r)
      const v = 150 + Math.round(60 * los())
      q.addColorStop(0, `rgba(${v},${v - 4},${v - 12},${0.35 + 0.45 * los()})`)
      q.addColorStop(1, `rgba(${v},${v - 4},${v - 12},0)`)
      g.fillStyle = q
      g.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    m = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.84), new THREE.MeshStandardMaterial({ map: tekstura(c), transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))
    m.rotation.x = -Math.PI / 2 + 0.02
    m.renderOrder = 2
    d.g.add(m)
    KURZ.set(d, m)
    const q = m
    d.poZeruj.push(() => (q.visible = false))
  }
  m.visible = ile > 0.004
  m.position.set(p[0], (bry(d.typ).S(WN[d.typ].szcz.zr[0]) - 1.04) / 10 + 0.014, p[2]) // wierzch suwaka jest poziomy
  ;(m.material as THREE.MeshStandardMaterial).opacity = ile
}

// ───────────────────────── nakładki ─────────────────────────

/** schemat: spód podkładu z wycięciem między etykietami */
const Wyciecie: React.FC<{ t: number; od: number; doo: number; x: number; y: number }> = ({ t, od, doo, x, y }) => {
  if (t < od || t > doo + 0.16) return null
  const w = k(t, od, od + 0.24, SPR)
  const u = k(t, od + 0.12, od + 0.36, OUT)
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${lerp(0.75, 1, w)})`, opacity: k(t, od, od + 0.1) * (1 - k(t, doo, doo + 0.14, IN)), background: '#FFFFFF', borderRadius: 20, padding: '20px 26px 14px', boxShadow: '0 10px 34px rgba(19,32,43,.18)', textAlign: 'center' }}>
      <svg width={300} height={176} style={{ display: 'block' }}>
        <rect x={0} y={0} width={300} height={176} rx={6} fill="#B7AA85" />
        <rect x={8} y={0} width={284} height={76} fill="#A89B77" />
        <rect x={8} y={100} width={284} height={76} fill="#A89B77" />
        <rect x={150 - 46 * u} y={79} width={92 * u} height={18} rx={9} fill="#FFFFFF" stroke="#6E6449" strokeWidth={3} />
      </svg>
      <div style={{ marginTop: 8, fontSize: 46, fontWeight: 650, letterSpacing: '-0.022em', color: TUSZ, lineHeight: 1.15 }}>wycięcie</div>
    </div>
  )
}

// ───────────────────────── film ─────────────────────────

const brakEtykiet = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K } = H
  const CX = H.CZUJ[0] // czujnik na środku
  // taśma uniesiona nad czujnik: w „t” droga od rolki jest dłuższa, więc odgina się dalej i łagodniej
  const unies = (x: number, kat = H.t ? 19 : 24) => uniesTasme(x, kat, H.t ? { so: 1.6, dl: 6 } : {})
  const wys = (x: number, kat?: number) => nadCzujnikiem(H, unies(x, kat)).h
  /** zaczęty wydruk: tyle etykiety wystaje, gdy drukarka staje */
  const WYST = 3.1
  const zaczety = (d: DrukarkaFilm) => d.etykiety({ posuw: WYST, wystaje: WYST, druk: 'druk' })
  /** rząd diod bez ekranu w kadrze: lektor mówi tu o drukarce bez ekranu */
  const DIO: V3 = [K.diody.cel[0], K.diody.cel[1], K.diody.cel[2] - (H.z620 ? 0.95 : 0.8)]

  // ═════ 1. Drukarka staje w pół etykiety, dioda z zielonej na czerwoną; ekran: Media Out; pokrywa w górę: rolka jest w środku ═════
  const ZAL = T(1, 'świeci') - 0.1
  const kom = T(1, 'komunikat')
  const med = T(1, 'media')
  const cho = T(1, 'chociaż')
  const ety = T(1, 'etykiety')
  const s2 = S(2)
  const bra = T(2, 'brak')
  const nie2 = T(2, 'nie')
  const pie = T(2, 'pierwsza')
  const czw = T(2, 'czwarta')
  const s3 = S(3)
  const OTW = cho + (H.t ? 0.24 : 0.08) // pokrywa rusza w górę
  const ZAM = bra - 0.12 // i zatrzaskuje się tuż przed wielkim słowem
  const nz = nazwaNaStart(B, ZAL)
  const k0: Kl[] = [
    ...nz.kad,
    kl(lerp(nz.N, ZAL, 0.62), K.diody, { dm: 1.2, cel: DIO }),
    kl(ZAL + 0.2, K.diody, { dm: 1.0, cel: DIO }),
  ]
  const k1: Kl[] = [
    kl(ZAL - 0.05, K.panel, { az: -16, dm: 1.24 }),
    kl(kom - 0.1, K.panel, { az: -8, dm: 1.12 }),
    kl(med - 0.1, K.ekran, { dm: 1.06 }),
    kl(cho + 0.02, K.ekran, { dm: 0.96 }),
    // wersja t: wysoka pokrywa zakrywała przy tym przelocie cały kadr na dwie klatki, więc kamera najpierw się odsuwa
    ...(H.t ? [kl(cho + 0.3, K.panel, { az: -14, dm: 1.4 })] : []),
    kl(ety + 0.55, K.otwarta, { dm: 1.06 }),
    kl(s2 + 0.05, K.otwarta, { dm: 0.98 }),
    kl(bra + 0.02, K.przod, { el: 10, dm: 1.42, cel: [0, H.YG * 0.69, 0] }),
    kl(nie2 - 0.1, K.przod, { az: -5, el: 9, dm: 1.37, cel: [0, H.YG * 0.69, 0] }),
    kl(pie - 0.55, K.diody, { dm: H.z620 ? 1.3 : 1.06, cel: DIO }),
    kl(s3 + 0.3, K.diody, { dm: H.z620 ? 1.12 : 0.88, cel: DIO }),
  ]
  const s1 = haslo({ tx: 'BRAK ETYKIET', ref: lot(nie2 - 0.35, k1, { dryf: 0 }), szer: 0.8 })
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      const c = lot(t, k0)
      const p = 0.35 + 2.75 * k(t, 0.12, 1.3, (x) => x)
      stan(d, H, 'etykiety', t, { z: 'gotowa', x: k(t, ZAL - 0.26, ZAL - 0.18) })
      d.etykiety({ posuw: p, wystaje: p, druk: 'druk' })
      nz.rys(d, c, t)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.ujecie({
    od: ZAL,
    krag: { p: H.LED, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k1)
      stan(d, H, 'etykiety', t)
      if (t < bra - 0.8) otworzKlape(d, t, OTW, ety + 0.5)
      else zamknijKlape(d, t, bra - 0.8, ZAM)
      zaczety(d)
      s1(d, c, oknoSlowa(t, bra - 0.02, nie2 - 0.04), '#FFFFFF', { dy: -0.9 * (1 - k(t, bra - 0.02, bra + 0.24, OUT)) })
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.podpis('etykiety są w środku', [H.X * 0.3, H.ROLKA[1] + 5.2, H.ROLKA[2] + 1], ety + 0.5, bra - 0.84, 400, -170)
  B.podpis('pierwsza: czerwona', H.LEDY.status, pie - 0.05, s3 - 0.08, H.z620 ? -40 : -120, -250)
  B.podpis('czwarta: czerwona', H.LEDY.supplies, czw - 0.05, s3 - 0.08, H.z620 ? 190 : 210, -250)
  B.napis('bez ekranu: dwie czerwone diody', T(2, 'wtedy') + 0.1, pie - 0.14)
  B.dz('druk', 0.12, 0.35, { dl: 1.1 })
  B.dz('szum', nz.N, 0.45)
  B.dz('lampka', ZAL - 0.22, 0.8)
  B.dz('uderzenie', ZAL + 0.12, 1)
  B.dz('szum', med - 0.35, 0.4)
  B.dz('lampka', med + 0.02, 0.8)
  B.dz('klik', OTW - 0.04, 0.6)
  B.dz('pokrywa', OTW + 0.16, 0.7)
  B.dz('pokrywa', bra - 0.6, 0.5)
  B.dz('uderzenie', ZAM, 1)
  B.dz('szum', nie2 + 0.3, 0.4)
  B.dz('lampka', pie, 0.7)
  B.dz('lampka', czw, 0.7)

  // ═════ 3. Nie wyłączaj: zaczęty wydruk; żółte zatrzaski, pokrywa w górę ═════
  const nie = T(3, 'nie')
  const str = T(3, 'stracisz')
  const zac = T(3, 'zaczęty')
  const poc = T(3, 'pociągnij')
  const zol = T(3, 'żółte')
  const lat = T(3, 'zatrzaski')
  const otw = T(3, 'otwórz')
  const s4 = S(4)
  const k3: Kl[] = [
    { ...kl(s3, K.panel, { dm: 0.98 }), dy: H.t && !H.z620 ? 0.06 : 0 }, // ZD621t: podpis nad paskiem diod
    { ...kl(str - 0.1, K.panel, { dm: H.t && !H.z620 ? 0.9 : 0.86 }), dy: H.t && !H.z620 ? 0.08 : 0 },
    kl(zac + 0.05, K.wylot, { az: -20, el: 26, dm: 0.92 }),
    kl(poc - 0.15, K.wylot, { az: -14, el: 23, dm: 0.88 }),
    // z boku, żeby było widać żółty zatrzask i jego ruch do przodu
    kl(zol + 0.05, K.przod, { az: -50, el: 16, dm: H.t ? 0.74 : 0.8, cel: H.t ? [-3, 9.4, 1] : [-3, 8.2, 1] }),
    kl(otw, K.przod, { az: -46, el: 17, dm: H.t ? 0.8 : 0.86, cel: H.t ? [-2, 10, 0] : [-2, 8.8, 0] }),
    kl(s4 + 0.1, K.otwarta, { az: -34, dm: 0.96 }),
  ]
  B.ujecie({
    od: s3,
    krag: { p: H.LEDY.supplies, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3)
      stan(d, H, 'etykiety', t)
      otworzKlape(d, t, otw + 0.05, otw + 0.85)
      d.zatrzaskPociagnij(k(t, lat - 0.1, lat + 0.15, OUT) * (1 - k(t, otw + 0.25, otw + 0.45)))
      zaczety(d)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('nie wyłączaj drukarki', nie - 0.05, str + 0.1)
  B.N.push({ od: nie, doo: str + 0.14, el: (t, c) => <Zakaz t={t} od={nie + 0.05} doo={str + 0.12} kadr={c} p={H.GUZ.moc} r={104} /> })
  B.podpis('zaczęty wydruk', [2.2, H.t ? 6.2 : 7.0, H.WYL[2] + 2.1], zac - 0.02, poc - 0.2, 400, 150)
  B.podpis('żółty zatrzask, z obu stron', H.ZATRZ(-1), zol - 0.02, otw - 0.02, -330, 250)
  B.napis('otwórz pokrywę', otw - 0.05, s4 - 0.1)
  B.dz('dotyk', nie + 0.1, 0.7)
  B.dz('szum', str + 0.15, 0.4)
  B.dz('klik', lat, 0.8)
  B.dz('klik', lat + 0.08, 0.6)
  B.dz('pokrywa', otw + 0.15, 0.8)

  // ═════ 4. Na podkładzie brakuje etykiety: przeciągnij dalej, aż następna przykryje wałek ═════
  const nie4 = T(4, 'nie')
  const prz = T(4, 'przeciągnij')
  const nas = T(4, 'przykryje')
  const s5 = S(5)
  const P0 = -0.5
  const W0 = 2.4 // przed brakującą etykietą wystaje koniec tej zadrukowanej
  const k4: Kl[] = [
    kl(s4, K.pulpit, { az: -28, el: 44, dm: 0.98 }),
    kl(nie4 + 0.2, K.pulpit, { az: -22, el: 46, dm: 0.82, cel: [0, H.WALEK[1], H.WALEK[2] - 0.6] }),
    kl(prz, K.pulpit, { az: -24, el: 42, dm: 0.84, cel: [0, H.WALEK[1] - 0.2, H.WALEK[2]] }),
    kl(s5, K.pulpit, { az: -34, el: 36, dm: 0.96, cel: [0, H.WALEK[1] - 0.6, H.WALEK[2] + 0.8] }),
  ]
  const ciag = (t: number) => 5.4 * k(t, prz + 0.1, nas + 0.15, IO)
  B.ujecie({
    od: s4,
    krag: { p: H.WALEK, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4)
      d.otworz(1)
      const p = ciag(t)
      d.etykiety({ posuw: P0 + p, wystaje: W0 + p, druk: 'druk' })
      bezEtykiety(d, 0, 0, P0 + p, W0 + p)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.podpis('brakuje etykiety', [0.6, H.WALEK[1] + 0.35, H.WALEK[2] - 0.6], nie4 - 0.05, prz - 0.12, 400, -200)
  B.napis('przeciągnij podkład dalej', prz - 0.05, s5 - 0.1)
  B.podpis('etykieta na wałku', [-2.6, H.WALEK[1] + 0.35, H.WALEK[2] - 0.4], nas + 0.1, s5 - 0.08, -330, -150)
  B.dz('szum', s4, 0.35)
  B.dz('dotyk', nie4, 0.6)
  B.dz('wysun', prz + 0.15, 0.8)
  B.dz('klik', nas + 0.15, 0.6)

  // ═════ 5. Mały żółty suwak pod etykietami: z boku światło czerwone, na środku zielone ═════
  const mal = T(5, 'mały')
  const prw = T(5, 'przerwami')
  const srd = T(5, 'środku')
  const s6 = S(6)
  const X0 = H.t ? -4.6 : -4.0
  const k5: Kl[] = [
    kl(s5, K.pulpit, { az: -24, el: 30, dm: 0.94 }),
    kl(mal + 0.3, K.czujnik, { az: -20, el: 27, d: 20, cel: [X0 + 1.4, H.CZUJ[1] + 0.8, H.CZUJ[2]] }),
    kl(prw, K.czujnik, { az: -14, el: 28, d: 24, cel: [-1.2, H.CZUJ[1] + 1.0, H.CZUJ[2]] }),
    kl(s6, K.czujnik, { az: -8, el: 25, d: 22, cel: [CX - 0.2, H.CZUJ[1] + 1.1, H.CZUJ[2]] }),
  ]
  const suw = (t: number) => lerp(X0, CX, k(t, prw + 0.1, srd + 0.1, IO))
  B.ujecie({
    od: s5,
    krag: { p: H.CZUJ, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k5)
      d.otworz(1)
      d.etykiety({ posuw: 0.2, wystaje: 0.5, druk: 'puste', tor: unies(k(t, s5 + 0.05, s5 + 0.85, IO)) })
      const o = czujnikNa(d, H, suw(t))
      d.promien(o, wys(1), miesz(CZERWONY, ZIELONY, k(t, srd - 0.05, srd + 0.15)), k(t, s5 + 0.9, s5 + 1.2))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.podpis('mały żółty suwak', [X0, H.CZUJ[1] + 0.1, H.CZUJ[2]], mal - 0.05, T(5, 'przy') - 0.1, 330, 190)
  B.napis('etykiety z przerwami: czujnik na środku', T(5, 'przy') - 0.05, s6 - 0.1)
  B.dz('wysun', s5 + 0.3, 0.45)
  B.dz('lampka', s5 + 1.05, 0.7)
  B.dz('dotyk', mal, 0.6)
  B.dz('nasun', prw + 0.15, 0.7)
  B.dz('klik', srd + 0.1, 0.8)

  // ═════ 6. Czarny znacznik na spodzie podkładu: czujnik dokładnie pod nim ═════
  const cza = T(6, 'czarny')
  const wyc = T(6, 'wycięcie')
  const ust = T(6, 'ustaw')
  const dok = T(6, 'pod')
  const s7 = S(7)
  const XZ = -2.7
  const U6 = unies(1, H.t ? 24 : 30)
  const NC = nadCzujnikiem(H, U6)
  const PZ = NC.s + 5.4 // znacznik stoi dokładnie nad czujnikiem
  const k6: Kl[] = [
    kl(s6, K.czujnik, { az: -4, el: 8, d: 32, cel: [-1, H.CZUJ[1] + 2.6, H.CZUJ[2]] }),
    kl(cza + 0.3, K.czujnik, { az: -12, el: 5, d: 27, cel: [-1.6, H.CZUJ[1] + 2.4, H.CZUJ[2]] }),
    kl(ust, K.czujnik, { az: -14, el: 6, d: 25, cel: [-1.4, H.CZUJ[1] + 2.0, H.CZUJ[2]] }),
    kl(s7, K.czujnik, { az: -18, el: 9, d: 22, cel: [XZ + 0.4, H.CZUJ[1] + 1.7, H.CZUJ[2]] }),
  ]
  B.ujecie({
    od: s6,
    krag: { p: [CX, H.CZUJ[1], H.CZUJ[2]], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6)
      d.otworz(1)
      d.etykiety({ posuw: PZ, wystaje: 0.5, druk: 'puste', tor: U6 })
      znaczniki(d, 0, 3, PZ, 0.5, XZ, U6)
      const o = czujnikNa(d, H, lerp(CX, XZ, k(t, ust + 0.1, dok + 0.1, IO)))
      d.promien(o, NC.h, miesz(CZERWONY, ZIELONY, k(t, dok, dok + 0.2)), 1)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.podpis('czarny znacznik', pktTasmy(H, NC.s, XZ, -0.03, U6), cza - 0.05, ust - 0.12, -300, -170)
  B.N.push({ od: wyc - 0.3, doo: ust + 0.1, el: (t) => <Wyciecie t={t} od={wyc - 0.3} doo={ust - 0.1} x={1610} y={250} /> })
  B.napis('czujnik pod znacznikiem albo wycięciem', ust - 0.02, s7 - 0.1)
  B.dz('szum', s6, 0.3)
  B.dz('dotyk', cza, 0.6)
  B.dz('dotyk', wyc - 0.2, 0.5)
  B.dz('nasun', ust + 0.15, 0.7)
  B.dz('klik', dok + 0.1, 0.8)

  // ═════ 7. Kurz na okienku: światło słabnie i czerwienieje; suchy patyczek, prowadnice do rolki, pokrywa ═════
  const kur = T(7, 'kurz')
  const prt = T(7, 'przetrzyj')
  const suc = T(7, 'suchym')
  const pot = T(7, 'potem')
  const dos = T(7, 'dosuń')
  const rol = T(7, 'rolki')
  const zam = T(7, 'zamknij')
  const s8 = S(8)
  const ZAT = zam + 0.78
  const [C0, C1] = [prt + 0.2, pot - 0.12] // patyczek na okienku
  const k7: Kl[] = [
    kl(s7, K.czujnik, { az: -16, el: 26, d: 21, cel: [CX, H.CZUJ[1] + 1.0, H.CZUJ[2]] }),
    kl(kur + 0.1, K.czujnik, { az: -12, el: 33, d: 14.5, cel: [CX + 0.1, H.CZUJ[1] + 0.7, H.CZUJ[2]] }),
    kl(C0 + 0.2, K.czujnik, { az: -16, el: 28, d: 17, cel: [CX, H.CZUJ[1] + 0.8, H.CZUJ[2]] }),
    kl(pot, K.czujnik, { az: -20, el: 25, d: 20, cel: [CX, H.CZUJ[1] + 1.0, H.CZUJ[2]] }),
    kl(dos + 0.3, K.rolka, { az: -24, el: 42, dm: 0.98 }),
    kl(zam - 0.05, K.rolka, { az: -30, el: 38, dm: 1.02 }),
    kl(zam + 0.55, K.calosc, { dm: 1.04 }),
    kl(s8 + 0.2, K.calosc, { dm: 0.98 }),
  ]
  B.ujecie({
    od: s7,
    krag: { p: [XZ, H.CZUJ[1], H.CZUJ[2]], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7)
      if (t < zam) d.otworz(1)
      else zamknijKlape(d, t, zam, ZAT)
      const w = 1 - k(t, pot + 0.12, dos + 0.35, IO)
      d.etykiety({ posuw: 0.2, wystaje: 0.5, druk: 'puste', tor: unies(w) })
      d.prowadnice(SZER / 2 + 0.03 + 1.5 * (1 - k(t, dos + 0.25, rol + 0.12, IOQ)))
      const o = czujnikNa(d, H, CX)
      // czysto robi się pod patyczkiem, w połowie przecierania
      const cz = k(t, C0 + 0.25, C1 - 0.2, IO)
      kurz(d, o, 1 - cz)
      const mig = lerp(0.42 + 0.14 * Math.sin(t * 17) * Math.sin(t * 7.3), 1, cz)
      d.promien(o, wys(1) * w, miesz(CZERWONY, ZIELONY, k(cz, 0.55, 0.95)), mig * k(w, 0.35, 0.8))
      czyscCzujnik(d, H, t, C0, C1, CX)
      stan(d, H, 'etykiety', t)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.podpis('kurz na czujniku', [CX + 0.55, H.CZUJ[1] + 0.16, H.CZUJ[2] + 0.1], kur - 0.05, prt + 0.1, 360, 190)
  B.napis('suchy patyczek', suc - 0.08, pot + 0.06)
  B.napis('prowadnice do rolki', dos - 0.02, zam - 0.12)
  B.dz('lampka', s7 + 0.25, 0.4)
  B.dz('dotyk', C0 + 0.05, 0.5)
  B.dz('dotyk', C0 + 0.6, 0.4)
  B.dz('lampka', C1 - 0.25, 0.7)
  B.dz('nasun', dos + 0.25, 0.7)
  B.dz('klik', rol + 0.12, 0.7)
  B.dz('pokrywa', zam + 0.2, 0.6)
  B.dz('uderzenie', ZAT, 0.9)

  // ═════ 8. Kalibracja: przycisk pauzy i anulowania razem przez dwie sekundy, drukarka wysuwa i mierzy etykiety ═════
  const zmi = T(8, 'zmierzyć')
  const trz = T(8, 'przytrzymaj')
  const pau = T(8, 'pauzy')
  const anu = T(8, 'anulowania')
  const prze = T(8, 'przez')
  const s9 = S(9)
  const TRZ0 = pau - 0.12
  const PUSC = TRZ0 + 2
  const GZ: V3 = [K.guziki.cel[0], K.guziki.cel[1], K.guziki.cel[2] + (H.z620 ? 0.9 : -0.7)] // przyciski niżej: u góry stoi napis
  const MOC = s9 + 0.62
  const zie = T(9, 'zielona')
  const dru = T(9, 'drukuj')
  const s10 = S(10)
  const NIK = MOC - 0.46 // komunikat znika z ekranu
  // panel i wylot naraz: drukarka mierzy etykiety, komunikat znika, dioda zielenieje; dalej jedno ujęcie do GOTOWE
  const WYJ: Kl[] = [
    kl(PUSC + 0.42, K.przod, { az: -8, el: 46, dm: H.t ? 0.8 : 0.88, cel: [0, H.YG * 0.68, 3.4] }),
    kl(NIK + 0.08, K.przod, { az: -8, el: 44, dm: H.t ? 0.78 : 0.86, cel: [0, H.YG * 0.68, 3.4] }),
    kl(MOC + 0.2, K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
    kl(dru - 0.1, K.przod, { az: -5, el: 8, dm: 1.41, cel: [0, H.YG * 0.7, 0] }),
    kl(s10 - 0.25, K.wylot, { az: -20, el: 25, dm: 1.06, cel: [0, 6.2, H.WYL[2] + 3] }),
    kl(s10 + 0.4, K.wylot, { az: -16, el: 24, dm: 1.02, cel: [0, 6.2, H.WYL[2] + 3] }),
  ]
  const k8: Kl[] = [
    kl(s8, K.calosc, { az: -18, el: 34, dm: 0.96 }),
    kl(zmi, K.przod, { az: -10, el: 38, dm: 0.86, cel: [0, H.YG * 0.6, 2] }),
    { ...kl(trz + 0.35, K.guziki, { az: 2, dm: (H.z620 ? 1.28 : 1.3) * (H.z620 && H.t ? 1.09 : 1), cel: GZ }), dy: H.z620 ? 0.045 : 0 }, // ZD620: podpis nad rzędem diod
    { ...kl(PUSC - 0.1, K.guziki, { az: 5, dm: (H.z620 ? 1.2 : 1.16) * (H.z620 && H.t ? 1.09 : 1), cel: GZ }), dy: H.z620 ? 0.055 : 0 },
    ...WYJ,
  ]
  const mierz = (t: number) => bieg(t, PUSC + 0.12, s9 + 0.55, 12)
  B.ujecie({
    od: s8,
    krag: { p: H.LED, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k8)
      stan(d, H, 'gotowa', t, { z: 'etykiety', x: k(t, NIK, NIK + 0.1) })
      const w = trzymaj(t, TRZ0, PUSC)
      d.wcisnij('pauza', w)
      d.wcisnij('anuluj', w)
      const p = mierz(t)
      d.etykiety({ posuw: 0.2 + p, wystaje: 0.5 + p, druk: 'puste' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('drukarka mierzy etykiety', zmi - 0.1, trz - 0.05)
  B.podpis('pauza', H.GUZ.pauza, pau - 0.06, PUSC + 0.05, H.z620 ? -330 : 330, H.z620 ? 175 : -20)
  B.podpis('anulowanie', H.GUZ.anuluj, anu - 0.06, PUSC + 0.05, 330, H.z620 ? 60 : 20)
  B.napis('oba razem przez 2 sekundy', prze - 0.05, PUSC + 0.25)
  B.R.push({ i: 'pauza', od: TRZ0, doo: PUSC }, { i: 'anuluj', od: TRZ0, doo: PUSC })
  B.dz('szum', trz, 0.35)
  B.dz('klik', TRZ0, 0.9)
  B.dz('klik', TRZ0 + 0.05, 0.6)
  B.dz('klik', PUSC, 0.7)
  B.dz('druk', PUSC + 0.12, 0.4, { dl: s9 + 0.35 - PUSC })

  // ═════ 9. Komunikat znika, zielone zalanie z diody i GOTOWE; druk rusza ═════
  const s9w = haslo({ tx: 'GOTOWE', ref: lot(dru - 0.2, k8, { dryf: 0 }), szer: 0.74 })
  const p9 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k8)
    stan(d, H, 'gotowa', t)
    const p = bieg(t, dru - 0.1, s10 + 0.1, 8.5)
    d.etykiety({ posuw: p, wystaje: Math.min(11.5, 0.3 + p), druk: 'druk' })
    s9w(d, c, oknoSlowa(t, MOC + 0.06, dru + 0.1), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC + 0.06, MOC + 0.28, OUT)) })
    return c
  }
  B.ujecie({ od: MOC - 0.36, krag: { p: H.LED, dl: 0.36 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.podpis('zielona dioda', H.LED, zie - 0.05, dru - 0.12, 700, 190)
  B.napis('drukuj dalej', T(9, 'dalej') - 0.05, s10 - 0.08)
  B.dz('lampka', NIK, 0.9)
  B.dz('uderzenie', MOC, 1)
  B.dz('klik', zie, 0.5)
  B.dz('druk', dru - 0.1, 0.45, { dl: s10 - dru })

  // ═════ 10. Komunikat wraca: czerwień; światło czujnika gaśnie; plansza serwisu ═════
  const wra = T(10, 'wraca')
  const czu = T(10, 'czujnik')
  const usz = T(10, 'uszkodzony')
  const zgl = T(10, 'zgłoś')
  const k10a: Kl[] = [
    kl(s10, K.przod, { az: -10, el: 40, dm: 0.92, cel: [0, H.YG * 0.6, 2] }),
    kl(wra + 0.1, K.panel, { az: -8, dm: H.z620 ? 0.94 : 1.0 }),
    kl(czu + 0.3, K.panel, { az: -6, dm: H.z620 ? 0.84 : 0.88 }),
  ]
  B.ujecie({ od: s10, krag: { p: [0, 6.4, H.WYL[2] + 2], dl: 0.36 }, poza: (d, t) => { const c = lot(t, k10a); stan(d, H, 'etykiety', t); return { kadr: c, ust: zalane(CZERW, c) } } })
  const W10 = czu - 0.16
  const k10b: Kl[] = [
    kl(W10, K.czujnik, { az: -26, el: 30, d: 29, cel: [CX, H.CZUJ[1] + 1.2, H.CZUJ[2]] }),
    kl(usz, K.czujnik, { az: -18, el: 26, d: 23, cel: [CX, H.CZUJ[1] + 1.1, H.CZUJ[2]] }),
    kl(zgl + 0.4, K.czujnik, { az: -14, el: 25, d: 21, cel: [CX, H.CZUJ[1] + 1.0, H.CZUJ[2]] }),
  ]
  B.ujecie({
    od: W10,
    krag: { p: H.EKR.sr, dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k10b)
      d.otworz(1)
      stan(d, H, 'etykiety', t)
      d.etykiety({ posuw: 0.2, wystaje: 0.5, druk: 'puste', tor: unies(1) })
      const o = czujnikNa(d, H, CX)
      d.promien(o, wys(1), CZERWONY, (0.8 + 0.2 * Math.cos((t - W10) * 15)) * (1 - k(t, usz, usz + 0.3)))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.podpis('czujnik', [CX, H.CZUJ[1] + 0.1, H.CZUJ[2]], czu + 0.12, zgl - 0.16, 330, 190)
  B.napis('może być uszkodzony', T(10, 'może') - 0.02, zgl - 0.16)
  B.dz('uderzenie', s10 + 0.1, 0.8)
  B.dz('lampka', wra - 0.1, 0.8)
  B.dz('szum', W10, 0.35)
  B.dz('prasa', usz + 0.05, 0.7)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: [CX, H.CZUJ[1], H.CZUJ[2]] })
  return q
}

export const Zd620dBrakEtykiet = utworzFilm('ZD620d', brakEtykiet)
export const Zd620tBrakEtykiet = utworzFilm('ZD620t', brakEtykiet)
export const Zd621dBrakEtykiet = utworzFilm('ZD621d', brakEtykiet)
export const Zd621tBrakEtykiet = utworzFilm('ZD621t', brakEtykiet)
