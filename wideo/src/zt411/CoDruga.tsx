import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, k, lerp } from '../hc100/wspolne'
import { wysun } from '../zt231/Docisk'
import { CZERW, IOQ, bieg, jasno, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { GUZIK, LISTA_JAKOSC, WIERSZ, type StanEkranu } from './ekrany'
import { CZERWONY, ET_X, SKOK, S_CZUJ, SZER_W, Wstega, ZIELONY, tor, type Drukarka } from './model'
import type { Poza } from './Zasoby'
import { ZIEL, ZOLTE, azK, cien, czyscWalek, haslo, lotMenu, oknoSlowa, otwarta, panel, R_EK, R_LISTA, R_WYBOR, scenaKoncowa, tylkoPustka, utworzFilm, zalane, type Budowa, type Koniec, type Ujecie } from './Zestaw'

// „Drukuje co drugą etykietę” na ZT411 i ZT421 (port filmu ZT231): typ etykiet, kalibracja czujnika, wałek, przerwa 2–4 mm.
// Motyw: co drugi znika. Co druga etykieta jest pusta, co drugie słowo gaśnie, sceny zmieniają się co drugim pasem.
// Po kalibracji nic już nie znika.
// ZT421: szersze etykiety (10,6 cm) i komora szersza o W = 6,7 cm; kadry ogólne odsuwają się o F, zbliżenia etykiet o FE.

// ───────────────────────── etykiety z własnym nadrukiem ─────────────────────────
// ZT411 nie ma klasy Tasma ani d.teks z ZT231: pasek z własnym nadrukiem to osobna Wstega z płótnem rysowanym tutaj.

const PXCM = 120
const PAPIER = '#FBFBF8'
const PODKLAD = '#E7D9B4' // jak w modelu
/** linia druku: za nią etykieta jest zadrukowana (jak w modelu) */
const GL = -1.4
const KRESKI = (() => {
  const w: number[] = []
  let x = 11
  for (let i = 0; i < 49; i++) {
    x = (x * 31 + 17) % 101
    w.push(1 + (x % 4))
  }
  return w
})()
const kod = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  const j = w / KRESKI.reduce((a, b) => a + b, 0)
  KRESKI.forEach((q, i) => {
    if (i % 2 === 0) c.fillRect(x, y, q * j, h)
    x += q * j
  })
}
/** nadruk zwykłej etykiety serii (ten sam układ co „druk” w modelu); s = px na cm, W = szerokość podkładu w px */
const nadruk = (c: CanvasRenderingContext2D, s: number, W: number) => {
  c.fillStyle = '#15171A'
  c.textBaseline = 'alphabetic'
  const f = (w: number, r: number) => `${w} ${r * s}px InterHC, Inter, Arial, sans-serif`
  const x = 0.55 * s
  const sz = W - 2 * x
  c.font = f(800, 0.62)
  c.fillText('A12-04', x, 1.1 * s)
  c.font = f(550, 0.3)
  c.fillText('Magazyn 2  ·  regał 12', x, 1.62 * s)
  c.fillRect(x, 1.92 * s, sz, 0.045 * s)
  kod(c, x, 2.25 * s, sz, 1.75 * s)
  c.font = f(550, 0.32)
  c.textAlign = 'center'
  c.fillText('0411 2231 0098', W / 2, 4.5 * s)
  c.textAlign = 'left'
}

/** wiersz paska: przesunięcie nadruku w cm (0 = na swoim miejscu) albo null = pusta etykieta */
type Wiersz = number | null
const WLASNE = new WeakMap<Drukarka, Map<string, Wstega>>()
/** taśma, na której każda kolejna etykieta może mieć inny nadruk (wiersz 0 wychodzi pierwszy, potem cykl od nowa); etykiety = false: sam podkład */
const wlasnaTasma = (d: Drukarka, klucz: string, R: Wiersz[], etykiety = true): Wstega => {
  let M = WLASNE.get(d)
  if (!M) WLASNE.set(d, (M = new Map()))
  const jest = M.get(klucz)
  if (jest) return jest
  const W = Math.round(d.SZ * PXCM)
  const H = SKOK * PXCM
  const q = plotno(W, H * R.length)
  const c = q.getContext('2d')!
  c.fillStyle = PODKLAD
  c.fillRect(0, 0, W, H * R.length)
  if (etykiety)
    R.forEach((_, i) => {
      c.save()
      c.shadowColor = 'rgba(70,50,10,.45)'
      c.shadowBlur = 4
      c.fillStyle = PAPIER
      c.beginPath()
      c.roundRect(0.2 * PXCM, i * H + 0.15 * PXCM, W - 0.4 * PXCM, H - 0.3 * PXCM, 0.16 * PXCM)
      c.fill()
      c.restore()
    })
  // także rząd poza płótnem, żeby przesunięty nadruk przechodził przez łączenie
  for (let i = -1; i <= R.length; i++) {
    const v = R[(i + R.length) % R.length]
    if (v === null) continue
    c.save()
    c.translate(0, (R.length - 1 - i) * H - v * PXCM)
    nadruk(c, PXCM, W)
    c.restore()
  }
  const gora = tekstura(q, true)
  gora.repeat.set(1, 1 / R.length)
  // spód podkładu
  const p = plotno(W, H)
  const cp = p.getContext('2d')!
  cp.fillStyle = PODKLAD
  cp.fillRect(0, 0, W, H)
  cp.fillStyle = 'rgba(150,120,60,.10)'
  for (let i = 0; i < 5; i++) cp.fillRect(0, ((i + 0.5) / 5) * H, W, 2)
  const spod = tekstura(p, true)
  const t = new Wstega(() => [gora, spod], 160, 6)
  d.g.add(t.g)
  d.poZeruj.push(() => {
    t.g.visible = false
  })
  M.set(klucz, t)
  return t
}

const RZEDY: Record<'codruga' | 'przerwa' | 'slizg', Wiersz[]> = {
  codruga: [0, null],
  przerwa: [2.3, 2.75, 2.5, 2.9],
  slizg: [0, 0.3, 0.7, 1.2, 1.8, 2.4, 3, 3.6],
}
/** etykiety wychodzące z drukarki z własnym nadrukiem */
const pasek = (d: Drukarka, r: keyof typeof RZEDY, posuw: number, wystaje: number, ugiecie: number) => {
  d.etykiety({ posuw, wystaje, druk: 'puste', ugiecie })
  d.wydruk.g.visible = false
  wlasnaTasma(d, r, RZEDY[r]).ustaw(GL, Math.max(GL, wystaje), (s) => tor(s, ugiecie), ET_X, posuw, 'puste', d.SZ)
}
const skoki = (t: number, A: number[], dl = 0.3) => A.reduce((s, a) => s + wysun(t, a, a + dl, SKOK), 0)

// ───────────────────────── motyw ─────────────────────────

const PAS_DL = 0.24
const PAS_OD = 0.17
/** przejście: kadr w ośmiu pasach, najpierw nieparzyste z góry, potem parzyste z dołu */
const pasy = (a: number): Ujecie['sc'] => (t) => {
  const u = [k(t, a, a + PAS_DL, IOQ), k(t, a + PAS_OD, a + PAS_OD + PAS_DL, IOQ)]
  if (u[1] >= 0.9999) return null
  let p = ''
  for (let i = 0; i < 8; i++) {
    const h = 1080 * u[i % 2]
    if (h > 0.5) p += `M${240 * i} ${(i % 2 ? 1080 - h : 0).toFixed(1)}h240.5v${h.toFixed(1)}h-240.5Z`
  }
  return p || 'M0 0Z'
}
/** chwila, od której pasy zakrywają cały kadr */
const PELNE = PAS_OD + PAS_DL
const pasami = (B: Budowa, a: number, poza: Poza, g = 0.45) => {
  B.ujecie({ od: a, sc: pasy(a), poza })
  B.dz('szum', a + 0.2, g)
  B.dz('klik', a + 0.12, 0.3)
  B.dz('klik', a + 0.12 + PAS_OD, 0.3)
}
const wKolorze = (kol: string, poza: Poza): Poza => (d, t) => {
  const { kadr, ust } = poza(d, t)
  return { kadr, ust: zalane(kol, { cienR: ust.cienR, cienCel: ust.cienCel, podloga: ust.podloga }) }
}

/** Dwa wielkie słowa obok siebie, każde z osobnym kryciem: gaśnie zawsze całe słowo. h = wysokość w cm. */
const dwaSlowa = (a: string, b: string, ref: Kadr, h: number) => {
  let S: ReturnType<typeof haslo>[] | null = null
  return (d: Drukarka, c: Kadr, kryc: [number, number], kol: string) => {
    if (!S) {
      const [ra, rb] = [d.szerHasla(a) * h, d.szerHasla(b) * h]
      const W = ra + rb + 0.42 * h
      const az = azK(ref)
      const obok = (cm: number): Kadr => {
        const v: V3 = [cm * Math.cos(az), 0, -cm * Math.sin(az)]
        return { ...ref, poz: [ref.poz[0] + v[0], ref.poz[1], ref.poz[2] + v[2]], cel: [ref.cel[0] + v[0], ref.cel[1], ref.cel[2] + v[2]] }
      }
      S = [haslo({ tx: a, ref: obok((ra - W) / 2), maxH: h, szer: 9 }), haslo({ tx: b, ref: obok((W - rb) / 2), maxH: h, szer: 9 })]
    }
    S.forEach((s, i) => s(d, c, kryc[i], kol))
  }
}

// ───────────────────────── mechanizm i etykieta w pustej przestrzeni ─────────────────────────

/** mechanizm ze ścianką, bez obudowy; głowica, belka i taśma barwiąca odjeżdżają w górę: widać całą drogę etykiet */
const przekroj = (d: Drukarka) => {
  d.obudowa(false)
  d.czesci.sciana.visible = true
  d.odslon(1)
}
/** otwarta drukarka przy czujniku: drzwi i głowica w górze, głowica z belką odjeżdża poza kadr */
const DOB = 1.2 // czujnik pod środkiem etykiety (jak w filmie głównym ZT411)
const CZP: V3 = [DOB, 14.26, 9.53] // plamka czujnika na taśmie
const przyCzujniku = (d: Drukarka) => {
  d.otworz(1)
  otwarta(d, 1)
  d.odslon(1)
  d.czujnikX(DOB)
}
/** kreska w poprzek etykiet w miejscu s toru */
const kreska = (d: Drukarka, i: number, s: number, gr: number, kol: string, szer = 1) => {
  const [a, b] = [tor(s - gr / 2, 1), tor(s + gr / 2, 1)]
  const w = (d.SZ + 1.4) * szer
  d.dod.wstega(i, [[a[0], a[1] + 0.09], [b[0], b[1] + 0.09]], ET_X + d.SZ / 2 - w / 2, w, kol)
}
const Y = 60
/** odcinek etykiet leżący płasko; przerwa nr n jest w z = posuw − n · SKOK */
const plasko = (d: Drukarka, posuw: number) => {
  tylkoPustka(d)
  d.tasmy[0].ustaw(-34, 30, (s) => [s, Y], -d.SZ / 2, posuw, 'puste', d.SZ)
}
/** podświetlona przerwa w miejscu z (x = jak bardzo, 0..1) */
const swiecPrzerwe = (d: Drukarka, i: number, z: number, x: number, kol: string) => {
  if (x > 0.01) d.dod.wstega(i, [[z - 0.15, Y + 0.02], [z + 0.15, Y + 0.02]], (-d.SZ / 2) * x, d.SZ * x, kol)
}
const PUSTKA = { podloga: false, klucz: [-14, 100, 30] as V3, cienCel: [0, Y, 0] as V3, cienR: 22 }

/** wykres sygnału czujnika: nisko = etykieta, wysoko = przerwa; widac(t) = 0..1 */
const wykres = (B: Budowa, od: number, doo: number, widac: (t: number) => number, x0: number, y0: number) =>
  B.N.push({
    od,
    doo: doo + 0.16,
    el: (t) => {
      const [W, H] = [560, 150]
      const y = (v: number) => y0 + 46 + H * (1 - v)
      const we = k(t, od, od + 0.24, OUT)
      let p = ''
      for (let i = 0; i <= 280; i++) {
        const c = t - 2.4 * (1 - i / 280)
        if (c < od - 0.1) continue
        p += `${p ? 'L' : 'M'}${(x0 + 220 + (W - 30) * (i / 280)).toFixed(1)} ${y(widac(c)).toFixed(1)}`
      }
      const v = widac(t)
      return (
        <div style={{ opacity: we * (1 - k(t, doo, doo + 0.14, IN)), transform: `translateY(${24 * (1 - we)}px)` }}>
          <div style={{ position: 'absolute', left: x0, top: y0, width: 220 + W + 30, height: H + 92, background: '#FFFFFF', borderRadius: 22 }} />
          {(['przerwa', 'etykieta'] as const).map((n, i) => (
            <div key={n} style={{ position: 'absolute', left: x0 + 32, top: y(1 - i) - 27, fontSize: 42, fontWeight: 650, letterSpacing: '-0.02em', color: (i ? 1 - v : v) > 0.5 ? (i ? ZIEL : CZERW) : '#9AA5AD' }}>
              {n}
            </div>
          ))}
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            <path d={p} fill="none" stroke={TUSZ} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />
            <circle cx={x0 + 220 + W - 30} cy={y(v)} r={15} fill={v > 0.5 ? CZERW : ZIEL} />
          </svg>
        </div>
      )
    },
  })

// ───────────────────────── film ─────────────────────────

const coDruga = (B: Budowa): Koniec => {
  const { T, H } = B
  const { W } = H
  const F = H.z421 ? 1.12 : 1
  /** zbliżenia etykiet: ZT411 ma etykiety o połowę węższe niż ZT231, ZT421 tak szerokie jak ZT231 */
  const FE = H.z421 ? 1 : 0.8
  const SZ = SZER_W[H.w]
  const SRX = ET_X + SZ / 2
  /** czoło wałka (punkt na środku wałka), na którym kamera ustawia czyszczenie */
  const WX = (-2 + 10.4 + W) / 2
  const [s2, s3, s4, s5, s6, s7, s8, s9, s10] = [2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => B.S(n))
  const domyslnie = (d: Drukarka) => {
    panel(d, ['g', null, null, null, null])
    d.pokaz({ e: 'home', stan: 'idle' })
  }

  // ═════ 1. Druk, pusta, druk, pusta. CO DRUGA. Potem druk na przerwie ═════
  const co = T(1, 'co')
  const dr = T(1, 'drugą')
  const dru = T(1, 'drukuje')
  const prz = T(1, 'przerwie')
  const ALA = co - PELNE - 0.03 // czerwone pasy zakrywają kadr tuż przed słowem
  const BLI = dru - 0.14
  const RYTM = [0.06, 0.48, 0.9, 1.32, 1.74, 2.16, 2.58, 3, 3.42]
  const k1: Kl[] = [
    { t: 0, az: -34, el: 30, d: 21 * FE, cel: [SRX, 14.6, 26.6], fov: 34 },
    { t: 0.9, az: -20, el: 44, d: 25 * FE, cel: [SRX, 14.4, 26.8], fov: 34 },
    { t: 1.45, az: -14, el: 24, d: 50 * F, cel: [SRX - 1, 17, 21], fov: 30 },
    { t: ALA + 0.3, az: -8, el: 6, d: 104 * F, cel: [W / 2, 22.4, 0], fov: 28 },
    { t: BLI + 0.3, az: -3, el: 6, d: 102 * F, cel: [W / 2, 22.4, 0], fov: 28 },
  ]
  const slowa = dwaSlowa('CO', 'DRUGA', lot(dr + 0.3, k1, { dryf: 0 }), 14)
  const ZG = dr + 0.44 // drugie słowo gaśnie i wraca
  const p1: Poza = (d, t) => {
    domyslnie(d)
    pasek(d, 'codruga', 2 * SKOK + 1.2 + skoki(t, RYTM), 13.4, 0.66)
    const c = lot(t, k1)
    slowa(d, c, [oknoSlowa(t, co - 0.02, BLI - 0.01), oknoSlowa(t, dr - 0.02, BLI - 0.01) * (1 - k(t, ZG, ZG + 0.05) * (1 - k(t, ZG + 0.24, ZG + 0.3)))], '#FFFFFF')
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: 0, poza: p1 })
  pasami(B, ALA, wKolorze(CZERW, p1), 0.6)
  for (const a of RYTM) if (a < BLI - 0.2) B.dz('druk', a, 0.34, { dl: 0.28 })
  B.dz('uderzenie', co, 0.9)
  B.dz('uderzenie', dr, 0.9)
  B.dz('lampka', ZG, 0.7)
  B.dz('lampka', ZG + 0.26, 0.7)

  const RB = [BLI + 0.16, prz - 0.06]
  const PB = 2 * SKOK + 3 // po dwóch skokach przerwa stoi w s = 3
  const [pz, py] = tor(3, 0.66)
  const k1b: Kl[] = [
    { t: BLI, az: 10, el: 40, d: 33 * FE, cel: [SRX, 15.4, pz - 0.4], fov: 28 },
    { t: prz, az: -4, el: 56, d: 25 * FE, cel: [SRX, 15.6, pz], fov: 28 },
    { t: s2 + 0.4, az: -10, el: 62, d: 21 * FE, cel: [SRX, 15.6, pz - 0.2], fov: 28 },
  ]
  pasami(B, BLI, (d, t) => {
    domyslnie(d)
    pasek(d, 'przerwa', PB + skoki(t, RB), 13.4, 0.66)
    const c = lot(t, k1b)
    return { kadr: c, ust: zalane(CZERW, cien(c)) }
  })
  for (const a of RB) B.dz('druk', a, 0.4, { dl: 0.3 })
  B.podpis('druk na przerwie', [ET_X + Math.min(SZ, 5.6) - 0.6, py, pz], prz - 0.04, s2 - 0.28, 205, -150)

  // ═════ 2. Drukarka nie wie, gdzie jest koniec etykiety: kreska błądzi, potem trafia w przerwy ═════
  const nie = T(2, 'nie')
  const gdz = T(2, 'gdzie')
  const pok = T(2, 'pokazać')
  const P2 = 3 * SKOK + 1.1 // przerwy w s = 1,1; −4,3; −9,7
  const BLAD: [number, number][] = [[s2, 1.1], [nie - 0.1, -2.1], [nie + 0.26, -6.6], [gdz, -0.7], [gdz + 0.36, -8], [gdz + 0.72, -3.2], [gdz + 1.08, 0.2], [gdz + 1.44, -6.1]]
  const k2: Kl[] = [
    { t: s2 - 0.1, az: 46, el: 30, d: 56 * F, cel: [SRX + 1, 16, 13], fov: 28 },
    { t: nie + 0.2, az: 34, el: 46, d: 38 * FE, cel: [SRX, 16, 15.5], fov: 28 },
    { t: pok - 0.3, az: 18, el: 54, d: 33 * FE, cel: [SRX, 16, 16], fov: 28 },
    { t: s3 + 0.3, az: 10, el: 56, d: 32 * FE, cel: [SRX, 16, 16.2], fov: 28 },
  ]
  pasami(B, s2 - 0.12, (d, t) => {
    przekroj(d)
    d.etykiety({ posuw: P2, wystaje: 3.6, druk: 'puste' })
    const u = k(t, pok - 0.1, pok + 0.12, OUT)
    if (u <= 0) {
      const s = BLAD.reduce((v, [a, b]) => lerp(v, b, k(t, a, a + 0.12, IO)), 1.1)
      kreska(d, 0, s, 0.2, CZERW)
    } else {
      // najpierw co druga przerwa, potem reszta
      kreska(d, 0, -4.3, 0.3, ZIEL, u)
      const v = k(t, pok + 0.2, pok + 0.42, OUT)
      if (v > 0.01) for (const i of [1, 2]) kreska(d, i, i > 1 ? -9.7 : 1.1, 0.3, ZIEL, v)
    }
    const c = lot(t, k2)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  })
  B.napis('gdzie kończy się etykieta', gdz - 0.04, pok - 0.4)
  B.napis('tu jest przerwa', pok - 0.06, s3 - 0.28)
  for (const [a] of BLAD.slice(1)) B.dz('klik', a + 0.08, 0.5)
  B.dz('klik', pok, 0.9)
  B.dz('klik', pok + 0.26, 0.9)

  // ═════ 3. Menu › Print › Print Quality › Label Type; etykiety z przerwami; Gap/Notch ═════
  const men = T(3, 'menu')
  const jak = T(3, 'jakość')
  const rod = T(3, 'rodzaj')
  const pas = T(3, 'pasować')
  const gep = T(3, 'gap')
  const zPrz = T(3, 'z')
  const TYP = (wyb: number, traf?: number): StanEkranu => ({ e: 'wybor', karta: 2, nag: 'Print', nazwa: 'Label Type', op: ['Continuous', 'Gap/Notch', 'Mark'], wyb, traf })
  const wPasach = (a: number) => {
    const u = B.U[B.U.length - 1]
    delete u.krag
    u.od = a
    u.sc = pasy(a)
    B.dz('szum', a + 0.2, 0.45)
  }
  const NA = pas + 0.16
  const WR = gep - 0.46
  lotMenu(B, [
    { od: s3 - 0.12, e: { e: 'home', stan: 'idle' }, tr: men + 0.06, traf: true, r: R_EK(790) },
    { od: men + 0.34, e: { e: 'druk' }, tr: jak, traf: 0, r: R_EK(WIERSZ(0)[1] + 38) },
    { od: jak + 0.28, e: { e: 'lista', karta: 2, nag: 'Print', poz: LISTA_JAKOSC({ etykieta: 'Continuous' }) }, tr: rod + 0.04, traf: 4, r: R_LISTA(4) },
    { od: rod + 0.32, e: TYP(0) },
  ], NA + 0.6)
  wPasach(s3 - 0.14)
  B.sciezka([['Menu', men - 0.06], ['Print', T(3, 'druk') - 0.06], ['Print Quality', jak - 0.06], ['Label Type', rod - 0.06]], NA - 0.02)

  // etykiety z przerwami: świeci co druga przerwa, potem wszystkie
  const PF = 4.2
  const kF: Kl[] = [
    { t: NA - 0.1, az: -34, el: 34, d: 34 * FE, cel: [0, Y, 1], fov: 28 },
    { t: zPrz, az: -20, el: 46, d: 27 * FE, cel: [0, Y, 1], fov: 28 },
    { t: WR + 0.4, az: -12, el: 52, d: 25 * FE, cel: [0, Y, 1], fov: 28 },
  ]
  pasami(B, NA, (d, t) => {
    const p = PF + 4 * (t - NA) * (1 - k(t, zPrz - 0.5, zPrz)) * 0.6
    plasko(d, p)
    const [u, v] = [k(t, zPrz - 0.04, zPrz + 0.16, OUT), k(t, zPrz + 0.22, zPrz + 0.42, OUT)]
    const n0 = Math.floor((p + 4) / SKOK)
    ;[0, 1, 2].forEach((i) => swiecPrzerwe(d, i, p - (n0 - 1 + i) * SKOK, i % 2 ? u : v, ZOLTE))
    const c = lot(t, kF)
    return { kadr: c, ust: jasno(PUSTKA) }
  })
  B.napis('etykiety z przerwami', zPrz - 0.04, WR - 0.02)
  B.dz('klik', zPrz, 0.7)
  B.dz('klik', zPrz + 0.26, 0.7)

  // ═════ 4. Z powrotem na ekran: Gap/Notch, potem Sensors › Manual Calibration i karty kroków w jednym locie ═════
  const czk = T(4, 'czujnikach')
  const man = T(4, 'ręczną')
  const sta = T(4, 'start')
  const ekr = T(4, 'ekran')
  lotMenu(B, [
    { od: WR, e: (t) => TYP(t < gep + 0.04 ? 0 : 1), tr: gep + 0.04, traf: 1, r: R_WYBOR(1) },
    { od: s4 - 0.06, e: { e: 'druk' }, tr: czk, traf: 2, r: R_EK(WIERSZ(2)[1] + 38) },
    { od: czk + 0.26, e: { e: 'druk', sensory: 1 }, tr: man, traf: 3, r: R_EK(WIERSZ(3)[1] + 38) },
    { od: man + 0.26, e: { e: 'kal' }, tr: sta + 0.04, traf: true, r: 2 * R_EK(GUZIK[1] + 42) },
  ], s5, { talia: { od: ekr - 0.06, kon: s5 - 0.4 } })
  wPasach(WR)
  B.sciezka([['Gap/Notch', gep - 0.02]], s4 - 0.2)
  B.sciezka([['Print', s4 + 0.04], ['Sensors', czk - 0.06], ['Manual Calibration', man - 0.06], ['Start Calibration', sta - 0.06]], ekr - 0.1)
  B.sciezka([['krok po kroku', T(4, 'krok') - 0.06]], s5 - 0.14)

  // ═════ 5–6. W czujniku najpierw sam podkład, potem etykieta; sygnał i różnica ═════
  const czu = T(5, 'czujniku')
  const sam = T(5, 'sam')
  const mie = T(5, 'mierzy')
  const wra = T(6, 'wraca')
  const ODT = T(6, 'od')
  const zac = T(6, 'zacząć')
  const ETK = wra + 0.3
  const P0 = S_CZUJ - 3.6 + 2 * SKOK
  const ZA = 1.9 // na końcu przerwa stoi tuż za czujnikiem, żeby było ją widać
  const KONP = S_CZUJ + ZA + 4 * SKOK
  const P = (t: number) => lerp(lerp(P0, P0 + 6.4, k(t, ETK - 0.4, ETK, IO)), KONP, k(t, ODT, zac, (x) => (x < 0.12 ? (x * x) / 0.24 : x > 0.88 ? 0.88 - ((1 - x) * (1 - x)) / 0.24 : x - 0.06) / 0.88))
  /** 1 = w czujniku przerwa albo sam podkład */
  const przerwa = (t: number) => {
    const p = P(t)
    if (S_CZUJ > p - 2 * SKOK) return 1
    const q = ((((p - S_CZUJ) / SKOK) % 1) + 1) % 1
    const b = Math.min(q, 1 - q) * SKOK
    return 1 - k(b, 0.15, 0.3)
  }
  const k5: Kl[] = [
    { t: s5 - 0.1, az: 50, el: 16, d: 64 * F, cel: [4 + W / 2, 19.4, 7], fov: 28 },
    { t: czu + 0.1, az: 40, el: 33, d: 14, cel: [1.8, 14.4, 9.8], fov: 30 },
    { t: T(5, 'bez'), az: 32, el: 40, d: H.z421 ? 23 : 17, cel: [1.6 + (SZ - 5.6) / 2, 14.8, 11.6], fov: 30 },
    { t: mie, az: 46, el: 33, d: 16, cel: [1.8, 14.5, 10.2], fov: 30 },
    { t: ETK, az: 37, el: 31, d: 13.5, cel: [1.6, 14.4, 9.8], fov: 30 },
    { t: ODT + 0.7, az: 45, el: 36, d: 18, cel: [2, 14.6, 11], fov: 30 },
    { t: zac, az: 40, el: 39, d: 17, cel: [2, 14.6, 11], fov: 30 },
    { t: s7 + 0.3, az: 35, el: 41, d: 16, cel: [2, 14.6, 11], fov: 30 },
  ]
  pasami(B, s5 - 0.12, (d, t) => {
    domyslnie(d)
    przyCzujniku(d)
    const p = P(t)
    const gr = p - 2 * SKOK
    const wys = 2.6
    d.etykiety({ posuw: p, wystaje: Math.min(wys, gr), druk: 'puste' })
    if (gr < wys) wlasnaTasma(d, 'podklad', [null], false).ustaw(gr, wys, (s) => tor(s, 1), ET_X, p, 'puste', d.SZ)
    const w = przerwa(t)
    const puls = t > mie && t < mie + 0.9 ? 0.55 + 0.45 * Math.cos((t - mie) * 14) : 1
    d.swiatlo(k(t, czu - 0.3, czu) * puls, 1 - w, true, w > 0.5 ? CZERWONY : ZIELONY)
    if (t > zac - 0.05) kreska(d, 0, S_CZUJ + ZA, 0.3, ZIEL, k(t, zac - 0.05, zac + 0.15, OUT))
    const c = lot(t, k5)
    const bl = k(t, s5, czu)
    return { kadr: c, ust: jasno({ cienR: lerp(40, 12, bl), cienCel: [2.4, 14, 9.5], cien: 0.36 * (1 - bl), podloga: false }) }
  })
  B.podpis('czujnik', CZP, czu - 0.04, sam - 0.2, -330, -250)
  B.napis('sam podkład', sam - 0.04, T(5, 'drukarka') - 0.14)
  B.napis('mierzy przerwę', T(5, 'drukarka') - 0.04, wra - 0.16)
  B.napis('etykieta', T(6, 'etykieta') - 0.1, ODT - 0.1)
  B.napis('widzi różnicę', T(6, 'widzi') - 0.04, T(6, 'wie') - 0.12)
  B.napis('wie, gdzie zacząć', T(6, 'wie') - 0.02, s7 - 0.28)
  wykres(B, T(5, 'drukarka') - 0.1, s7 - 0.28, przerwa, 1050, 780)
  B.dz('lampka', czu, 0.8)
  B.dz('licznik', mie + 0.2, 0.4)
  B.dz('wysun', ETK - 0.2, 0.6)
  B.dz('klik', ETK, 0.8)
  B.dz('druk', ODT, 0.35, { dl: zac - ODT })
  B.dz('klik', zac, 1)
  // „bez etykiety”: obrys miejsca, w którym normalnie leży etykieta
  const BEZ = T(5, 'bez')
  const DRK = T(5, 'drukarka')
  const obrys = (() => {
    const Q: V3[] = []
    const [a, b, x0, x1] = [S_CZUJ + 1.5, S_CZUJ + 1.5 + SKOK - 0.3, ET_X + 0.2, ET_X + SZ - 0.2]
    for (let i = 0; i <= 8; i++) Q.push([x0, 0, lerp(a, b, i / 8)])
    for (let i = 8; i >= 0; i--) Q.push([x1, 0, lerp(a, b, i / 8)])
    return Q.map(([x, , s]): V3 => [x, tor(s, 1)[1] + 0.05, tor(s, 1)[0]])
  })()
  B.N.push({
    od: BEZ - 0.04,
    doo: DRK - 0.12,
    el: (t, c) => (
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, BEZ - 0.04, BEZ + 0.12) * (1 - k(t, DRK - 0.26, DRK - 0.13)) * (t > BEZ + 0.3 && t < BEZ + 0.42 ? 0 : 1) }}>
        <path d={`M${obrys.map((p) => naEkran(c, p).map((v) => v.toFixed(1)).join(' ')).join('L')}Z`} fill="none" stroke={TUSZ} strokeWidth={6} strokeDasharray="26 18" strokeLinejoin="round" />
      </svg>
    ),
  })
  B.dz('lampka', BEZ, 0.5)

  // ═════ 7. Wydruk ucieka, bo brudny wałek się ślizga ═════
  const prs = T(7, 'przesuwa')
  const wyc = T(7, 'wyczyść')
  const bru = T(7, 'brudny')
  const R7 = [s7 + 0.1, s7 + 0.48, s7 + 0.86, s7 + 1.24]
  const k7: Kl[] = [
    { t: s7 - 0.1, az: -26, el: 40, d: 30 * FE, cel: [SRX, 15.4, 24.6], fov: 30 },
    { t: prs, az: -12, el: 54, d: 25 * FE, cel: [SRX, 15.4, 25], fov: 30 },
    { t: wyc + 0.2, az: -6, el: 58, d: 23.5 * FE, cel: [SRX, 15.4, 25], fov: 30 },
  ]
  pasami(B, s7 - 0.12, (d, t) => {
    domyslnie(d)
    pasek(d, 'slizg', 2 * SKOK + 2.6 + skoki(t, R7), 13.4, 0.66)
    const c = lot(t, k7)
    return { kadr: c, ust: zalane(ZOLTE, cien(c)) }
  })
  for (const a of R7) B.dz('druk', a, 0.36, { dl: 0.28 })
  B.napis('wydruk się przesuwa', prs - 0.3, wyc - 0.2)
  const CZA = wyc + 0.34
  const CZB = s8 - 0.36
  const FW = H.z421 ? 1.3 : 1
  const k7b: Kl[] = [
    { t: wyc - 0.2, az: 36, el: 22, d: 30 * FW, cel: [WX, 16.6, 19.4], fov: 28 },
    { t: CZA + 0.2, az: 28, el: 24, d: 23 * FW, cel: [WX, 16.4, 19.6], fov: 28 },
    { t: s8 + 0.3, az: 22, el: 25, d: 21.5 * FW, cel: [WX + 0.4, 16.4, 19.6], fov: 28 },
  ]
  pasami(B, wyc - 0.16, (d, t) => {
    domyslnie(d)
    d.otworz(1)
    otwarta(d, 1)
    d.tasma.g.visible = d.wydruk.g.visible = false
    czyscWalek(d, t, CZA, CZB)
    const c = lot(t, k7b)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  })
  B.napis('wyczyść wałek', wyc + 0.22, bru - 0.14)
  B.napis('brudny się ślizga', bru - 0.04, s8 - 0.28)
  B.dz('nasun', CZA + 0.1, 0.5)
  B.dz('marszcz', lerp(CZA, CZB, 0.6), 0.4)

  // ═════ 8. Przerwa między etykietami: 2–4 mm ═════
  const prw = T(8, 'przerwa')
  const mus = T(8, 'musi')
  const dwo = T(8, 'dwóch')
  const czt = T(8, 'czterech')
  const mil = T(8, 'milimetrów')
  const G8 = 0.4 // przerwa, na którą najeżdża kamera
  const k8: Kl[] = [
    { t: s8 - 0.1, az: 22, el: 46, d: 40 * FE, cel: [0, Y, 0], fov: 28 },
    { t: prw - 0.1, az: 8, el: 66, d: 30 * FE, cel: [0.6 * FE, Y, 0.2], fov: 28 },
    { t: mus + 0.1, az: 0, el: 76, d: 10.6, cel: [SZ / 2 - 0.6, Y, G8], fov: 28 },
    { t: s9 + 0.3, az: -3, el: 78, d: 9.6, cel: [SZ / 2 - 0.4, Y, G8], fov: 28 },
  ]
  pasami(B, s8 - 0.12, (d, t) => {
    plasko(d, 5 * SKOK + G8)
    const [u, v] = [k(t, s8 + 0.5, s8 + 0.7, OUT), k(t, s8 + 0.78, s8 + 0.98, OUT)]
    const gas = 1 - k(t, prw + 0.2, mus)
    ;[-1, 0, 1].forEach((n, i) => swiecPrzerwe(d, i, G8 + n * SKOK, (n ? v : u) * (n ? gas : 1), ZOLTE))
    const c = lot(t, k8, { dryf: 0.4 })
    return { kadr: c, ust: jasno(PUSTKA) }
  })
  B.napis('sprawdź etykiety', T(8, 'etykiety') - 0.3, prw - 0.1)
  B.N.push({
    od: mus - 0.1,
    doo: s9 + 0.1,
    el: (t, c) => {
      const we = k(t, mus - 0.1, mus + 0.3, OUT)
      const [x, ya] = naEkran(c, [SZ / 2 + 0.16, Y, G8 - 0.15])
      const [x2, yb] = naEkran(c, [SZ / 2 + 0.16, Y, G8 + 0.15])
      const X = x + 100
      const tx = t < czt - 0.04 ? '2' : t < mil - 0.04 ? '2–4' : '2–4 mm'
      const wt = k(t, dwo - 0.06, dwo + 0.14, OUT)
      return (
        <div style={{ opacity: 1 - k(t, s9 - 0.16, s9 - 0.04, IN) }}>
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            <g stroke={TUSZ} strokeWidth={7} strokeLinecap="round" fill="none" opacity={Math.min(1, we * 3)}>
              <path d={`M${x} ${ya}H${x + 130 * we}M${x2} ${yb}H${x2 + 130 * we}`} />
              <path d={`M${X} ${ya - 88}V${ya - 12}M${X - 18} ${ya - 32}L${X} ${ya - 12}L${X + 18} ${ya - 32}M${X} ${yb + 88}V${yb + 12}M${X - 18} ${yb + 32}L${X} ${yb + 12}L${X + 18} ${yb + 32}`} />
            </g>
          </svg>
          <div style={{ position: 'absolute', left: x + 170, top: (ya + yb) / 2, transform: `translate(0,-50%) scale(${lerp(0.8, 1, wt)})`, transformOrigin: '0 50%', opacity: Math.min(1, wt * 3), background: '#FFFFFF', borderRadius: 22, padding: '6px 34px 14px', fontSize: 118, fontWeight: 720, letterSpacing: '-0.03em', lineHeight: 1.15, color: TUSZ, whiteSpace: 'pre' }}>{tx}</div>
        </div>
      )
    },
  })
  B.dz('klik', s8 + 0.54, 0.6)
  B.dz('klik', s8 + 0.82, 0.6)
  B.dz('wysun', mus, 0.5)
  B.dz('klik', dwo, 0.8)
  B.dz('klik', czt, 0.8)

  // ═════ 9. Teraz żadna etykieta nie znika ═════
  const got = T(9, 'gotowe')
  const GR = got - 0.46
  const R9 = [s9 + 0.06, s9 + 0.46, s9 + 0.86, s9 + 1.26, s9 + 1.66, s9 + 2.06, s9 + 2.46, s9 + 2.86]
  const k9: Kl[] = [
    { t: s9 - 0.1, az: 26, el: 50, d: 21 * FE, cel: [SRX, 14.8, 26.4], fov: 32 },
    { t: s9 + 0.8, az: 12, el: 46, d: 25 * FE, cel: [SRX, 15, 26], fov: 32 },
    { t: GR - 0.4, az: 6, el: 20, d: 62 * F, cel: [W / 2, 18, 12], fov: 29 },
    { t: GR + 0.28, az: 3, el: 6, d: 106 * F, cel: [W / 2, 22.5, 0], fov: 28 },
    { t: s10 + 0.4, az: -2, el: 6, d: 103 * F, cel: [W / 2, 22.5, 0], fov: 28 },
  ]
  const KON9 = s10 + 0.1
  const s9w = haslo({ tx: 'GOTOWE', ref: lot(got + 0.2, k9, { dryf: 0 }), szer: 0.76 })
  const p9: Poza = (d, t) => {
    domyslnie(d)
    d.etykiety({ posuw: 2 * SKOK + 1.2 + skoki(t, R9), wystaje: 13.4, druk: 'druk', ugiecie: 0.66 })
    const c = lot(t, k9)
    s9w(d, c, oknoSlowa(t, GR + 0.3, KON9 - 0.01), '#FFFFFF')
    return { kadr: c, ust: jasno(cien(c)) }
  }
  pasami(B, s9 - 0.12, p9)
  const [gz, gy] = tor(2, 0.66)
  B.ujecie({ od: GR, krag: { p: [SRX, gy, gz], dl: 0.36 }, poza: wKolorze(ZIEL, p9) })
  B.napis('każda na swoim miejscu', T(9, 'trafia') - 0.04, GR - 0.16)
  for (const a of R9) B.dz('druk', a, 0.38, { dl: 0.28 })
  B.dz('uderzenie', GR + 0.3, 1)

  // ═════ 10. Dalej pomija: czujnik gaśnie co drugi raz i w końcu całkiem ═════
  const cz10 = T(10, 'czujnik')
  const usz = T(10, 'uszkodzony')
  const zgl = T(10, 'zgłoś')
  const k10: Kl[] = [
    { t: s10, az: 56, el: 30, d: 44, cel: [3, 15, 9.6], fov: 30 },
    { t: cz10 + 0.1, az: 44, el: 30, d: 24, cel: [2, 14.6, 9.8], fov: 30 },
    { t: zgl + 0.4, az: 38, el: 31, d: 21, cel: [1.8, 14.5, 9.8], fov: 30 },
  ]
  pasami(B, KON9, (d, t) => {
    domyslnie(d)
    // bez obudowy: wokół mechanizmu widać żółte tło
    przekroj(d)
    d.czujnikX(DOB)
    const p = 9 + 7 * bieg(t, KON9, cz10 + 0.3, 1)
    d.etykiety({ posuw: p, wystaje: 2.6, druk: 'puste' })
    const f = ((t - KON9) / 0.4) % 1
    const moc = t > usz ? 0.12 * (1 - k(t, usz, usz + 0.5)) : (Math.floor((t - KON9) / 0.4) % 2 ? 0 : 1) * k(f, 0, 0.12)
    d.swiatlo(moc, 1, true, CZERWONY)
    const c = lot(t, k10)
    return { kadr: c, ust: zalane(ZOLTE, { cienR: 12, cienCel: [2.4, 14, 9.5], cien: 0, podloga: false }) }
  })
  B.podpis('czujnik', CZP, cz10 - 0.04, zgl - 0.2, -380, -210)
  B.napis('może być uszkodzony', T(10, 'może') - 0.02, zgl - 0.2)
  for (let a = KON9 + 0.4; a < usz; a += 0.4) B.dz('lampka', a, 0.45)
  B.dz('prasa', usz, 0.7)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: CZP })
  return q
}

export const Zt411DrukujeCoDrugaEtykiete = utworzFilm('ZT411', coDruga)
export const Zt421DrukujeCoDrugaEtykiete = utworzFilm('ZT421', coDruga)
