import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, k, lerp } from '../hc100/wspolne'
import { wysun } from '../zt231/Docisk'
import { CZERW, IOQ, bieg, jasno, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { GUZIK, KAFEL, LISTA_JAKOSC, WIERSZ, type StanEkranu } from './ekrany'
import { CZ_O, DROGA, ET_X, SKOK, SZER_W, WN, Wstega, ZIELONY, naCzujniku, tor, type Drukarka } from './model'
import type { Poza } from './Zasoby'
import { M, R_EK, R_LISTA, R_WYBOR, ZIEL, ZOLTE, azK, cien, czyscWalek, haslo, lotMenu, oknoSlowa, otwarta, panel, scenaKoncowa, tylkoPustka, utworzFilm, zalane, type Budowa, type Koniec, type Ujecie } from './Zestaw'

// „Drukuje co drugą etykietę” na ZT610 i ZT620: typ etykiet, kalibracja czujnika, wałek, przerwa 2–4 mm.
// Motyw: co drugi znika. Co druga etykieta jest pusta, sceny zmieniają się co drugim pasem, przerwy świecą najpierw co druga.
// Po kalibracji nic już nie znika.
// Tor etykiet jest w układzie mechanizmu (d.srodek): kamery i podpisy idą przez M(), paski z d.dod dostają przesunięcie WN.
// Czujnik etykiet: zielone światło idzie z dolnej części w górę. Sam podkład je przepuszcza, etykieta je zatrzymuje.

// ───────────────────────── czujnik etykiet ze światłem ─────────────────────────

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
const czesci = (d: Drukarka): Czesci => {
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
  if (kolo.length !== 2 || gora.length < 5) throw new Error(`CoDruga: inny czujnik w modelu (${kolo.length}, ${gora.length})`)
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

type StanCz = {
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
const ustawCzujnik = (d: Drukarka, { x, roz = 0, moc = 1, zas = 0, obr }: StanCz): V3 => {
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
const S_SW = (() => {
  for (let s = -DROGA; s < 0; s += 0.01) if (tor(s)[0] >= CZ_O.z) return s
  throw new Error('CoDruga: tor nie przechodzi przez czujnik')
})()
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
  let mapa = WLASNE.get(d)
  if (!mapa) WLASNE.set(d, (mapa = new Map()))
  const jest = mapa.get(klucz)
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
  d.srodek.add(t.g) // układ mechanizmu, tak jak tor etykiet
  d.poZeruj.push(() => {
    t.g.visible = false
  })
  mapa.set(klucz, t)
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

/** mechanizm ze ścianką, bez obudowy i bocznych płyt; głowica, belka i taśma barwiąca odjechały w górę: widać całą drogę etykiet */
const przekroj = (d: Drukarka) => {
  d.obudowa(false)
  d.czesci.sciana.visible = true
  d.odslon(1)
  d.plyty(false)
}
/** otwarta drukarka przy czujniku: drzwi w górze, głowica z belką i boczne płyty schowane */
const przyCzujniku = (d: Drukarka) => {
  d.otworz(1)
  otwarta(d, 1)
  d.odslon(1)
  d.plyty(false)
}
/** o tyle unosi się górna część czujnika, żeby było widać światło (etykiety idą w szczelinie 3 mm) */
const ROZ = 3.8
/** kreska w poprzek etykiet w miejscu s toru */
const kreska = (d: Drukarka, i: number, s: number, gr: number, kol: string, szer = 1) => {
  const [a, b] = [tor(s - gr / 2, 1), tor(s + gr / 2, 1)]
  const w = (d.SZ + 1.4) * szer
  d.dod.wstega(i, [[a[0] + WN.z, a[1] + WN.y + 0.09], [b[0] + WN.z, b[1] + WN.y + 0.09]], ET_X + d.SZ / 2 - w / 2, w, kol)
}
/** trzonek patyczka: od czubka w prawo, w górę i do przodu, pod uniesioną głowicą; dłuższy, żeby jego drugi koniec zostawał poza kadrem */
const Z_OS = new THREE.Vector3(0, 0, 1)
const DL_TRZ = 2.2
const trzonek = (d: Drukarka, v: V3) => {
  d.patyczek.quaternion.setFromUnitVectors(Z_OS, new THREE.Vector3(...v).normalize())
  const trzon = d.patyczek.children[1]
  const z0: number = (trzon.userData.z0 ??= trzon.position.z)
  trzon.scale.y = DL_TRZ
  trzon.position.z = z0 + 6.5 * (DL_TRZ - 1)
}
const Y = 60
/** odcinek etykiet leżący płasko (świat); przerwa nr n jest w z = posuw − n · SKOK */
const plasko = (d: Drukarka, posuw: number) => {
  tylkoPustka(d)
  d.tasmy[0].ustaw(-34, 30, (s) => [s - WN.z, Y - WN.y], -d.SZ / 2, posuw, 'puste', d.SZ)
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
            <div key={n} style={{ position: 'absolute', left: x0 + 32, top: y(1 - i) - 27, fontSize: 42, fontWeight: 650, letterSpacing: '-0.02em', color: (i ? 1 - v : v) > 0.5 ? (i ? ZIEL : '#C98500') : '#9AA5AD' }}>
              {n}
            </div>
          ))}
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            <path d={p} fill="none" stroke={TUSZ} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />
            <circle cx={x0 + 220 + W - 30} cy={y(v)} r={15} fill={v > 0.5 ? ZOLTE : ZIEL} />
          </svg>
        </div>
      )
    },
  })

// ───────────────────────── film ─────────────────────────

const coDruga = (B: Budowa): Koniec => {
  const { T, H } = B
  const { W } = H
  const P2W = W / 2
  const F = H.z620 ? 1.13 : 1
  /** zbliżenia etykiet i wałka: ZT620 ma je o 7 cm szersze */
  const FE = H.z620 ? 1.42 : 1
  const SZ = SZER_W[H.w]
  const SRX = ET_X + SZ / 2
  /** środek wałka */
  const WX = 3.5 + P2W
  /** światło czujnika w poprzek toru */
  const XS = ET_X + 2.8
  /** punkt światła: n = cm nad etykietami (świat) */
  const swiatlo = (n = 0.03): V3 => {
    const [z, y] = naCzujniku(0, n)
    return M(XS, y, z)
  }
  /** środek wiszącego paska etykiet, s cm za krawędzią odrywania (świat) */
  const naPasku = (s: number): V3 => {
    const [z, y] = tor(s, 0.66)
    return M(SRX, y, z)
  }
  const [s2, s3, s4, s5, s6, s7, s8, s9, s10] = [2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => B.S(n))
  void s6
  const domyslnie = (d: Drukarka) => {
    panel(d, ['g', null, null, null, null])
    d.pokaz({ e: 'home', stan: 'idle' })
  }

  // ═════ 1. Druk, pusta, druk, pusta. CO DRUGA. Potem druk na przerwie ═════
  const co = T(1, 'co')
  const dr = T(1, 'drugą')
  const dru = T(1, 'drukuje')
  const prz = T(1, 'przerwie')
  const SL = co - 0.16 // oba słowa wchodzą prawie razem: czytelne jako całość co najmniej 1 s
  const ALA = SL - PELNE + 0.03 // czerwone pasy zakrywają kadr tuż przed słowami
  const BLI = dru - 0.14
  const RYTM = [0.06, 0.48, 0.9, 1.32, 1.74, 2.16, 2.58, 3, 3.42]
  const k1: Kl[] = [
    { t: 0, az: -30, el: 30, d: 23 * FE, cel: naPasku(6), fov: 34 },
    { t: 0.9, az: -18, el: 42, d: 27 * FE, cel: naPasku(6), fov: 34 },
    { t: 1.45, az: -14, el: 22, d: 56 * F, cel: [SRX - 2, 27, 21], fov: 30 },
    { t: ALA + 0.3, az: -7, el: 6, d: 119 * F, cel: [P2W, 24.5, 0], fov: 28 },
    { t: BLI + 0.3, az: -2, el: 6, d: 116 * F, cel: [P2W, 24.5, 0], fov: 28 },
  ]
  const slowa = dwaSlowa('CO', 'DRUGA', lot(dr + 0.3, k1, { dryf: 0 }), 11.5)
  const p1: Poza = (d, t) => {
    domyslnie(d)
    pasek(d, 'codruga', 2 * SKOK + 1.2 + skoki(t, RYTM), 13.4, 0.66)
    const c = lot(t, k1)
    // słowa schodzą tuż przed pasami następnej sceny, żeby pasy nie cięły liter
    slowa(d, c, [oknoSlowa(t, SL, BLI + 0.02), oknoSlowa(t, SL + 0.05, BLI + 0.02)], '#FFFFFF')
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: 0, poza: p1 })
  pasami(B, ALA, wKolorze(CZERW, p1), 0.6)
  for (const a of RYTM) if (a < BLI - 0.2) B.dz('druk', a, 0.34, { dl: 0.28 })
  B.dz('uderzenie', SL + 0.08, 0.9)
  B.dz('uderzenie', dr, 0.6)

  const RB = [BLI + 0.1, BLI + 0.42] // druk staje, zanim lektor powie „na przerwie”
  const PB = 2 * SKOK + 3 // po dwóch skokach przerwa stoi w s = 3
  const [pz, py] = tor(3, 0.66)
  const k1b: Kl[] = [
    { t: BLI, az: 10, el: 38, d: 34 * FE, cel: M(SRX, py - 0.4, pz + 0.4), fov: 28 },
    { t: prz, az: -4, el: 54, d: 26 * FE, cel: M(SRX, py, pz + 0.4), fov: 28 },
    { t: s2 + 0.4, az: -10, el: 60, d: 22 * FE, cel: M(SRX, py, pz + 0.2), fov: 28 },
  ]
  pasami(B, BLI, (d, t) => {
    domyslnie(d)
    pasek(d, 'przerwa', PB + skoki(t, RB), 13.4, 0.66)
    const c = lot(t, k1b)
    return { kadr: c, ust: zalane(CZERW, cien(c)) }
  })
  for (const a of RB) B.dz('druk', a, 0.4, { dl: 0.3 })
  // wskaźnik trzyma się przerwy (żółtej linii), przez którą przechodzi kod kreskowy, także gdy pasek jeszcze dojeżdża
  const naPrzerwie = (t: number): V3 => {
    const [z, y] = tor(3 + skoki(t, RB) - RB.length * SKOK, 0.66)
    return M(ET_X + SZ * 0.62, y + 0.02, z)
  }
  B.podpis('druk na przerwie', naPrzerwie, Math.max(prz - 0.12, RB[1] + 0.2), s2 - 0.26, H.z620 ? 350 : 205, -190)

  // ═════ 2. Drukarka nie wie, gdzie jest koniec etykiety: kreska błądzi, potem trafia w przerwy ═════
  const nie = T(2, 'nie')
  const gdz = T(2, 'gdzie')
  const pok = T(2, 'pokazać')
  const PO2 = 3 * SKOK + 1.1 // przerwy w s = 1,1; −4,3; −9,7
  const BLAD: [number, number][] = [[s2, 1.1], [nie - 0.1, -2.1], [nie + 0.26, -6.6], [gdz, -0.7], [gdz + 0.36, -8], [gdz + 0.72, -3.2], [gdz + 1.08, 0.2], [gdz + 1.44, -6.1]]
  const k2: Kl[] = [
    { t: s2 - 0.1, az: 48, el: 28, d: 54 * F, cel: M(SRX + 1, 28, 12), fov: 28 },
    { t: nie + 0.2, az: 34, el: 44, d: 37 * FE, cel: M(SRX, 27.6, 15), fov: 28 },
    { t: pok - 0.3, az: 18, el: 52, d: 33 * FE, cel: M(SRX, 27.4, 15.4), fov: 28 },
    { t: s3 + 0.3, az: 10, el: 54, d: 32 * FE, cel: M(SRX, 27.4, 15.4), fov: 28 },
  ]
  pasami(B, s2 - 0.12, (d, t) => {
    przekroj(d)
    d.etykiety({ posuw: PO2, wystaje: 3.6, druk: 'puste' })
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
  B.napis('tu jest przerwa', pok - 0.06, s3 - 0.2)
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
  const TYP = (wyb: number): StanEkranu => ({ e: 'wybor', karta: 2, nag: 'Print', nazwa: 'Label Type', op: ['Continuous', 'Gap/Notch', 'Mark'], wyb })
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
    { od: s3 - 0.12, e: { e: 'home', stan: 'idle' }, tr: men + 0.06, traf: true, r: R_EK(KAFEL[1] + 60) },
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
    { t: zPrz, az: -20, el: 46, d: 28 * FE, cel: [0, Y, 1], fov: 28 },
    { t: WR + 0.4, az: -12, el: 52, d: 26 * FE, cel: [0, Y, 1], fov: 28 },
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
    { od: man + 0.26, e: { e: 'kal' }, tr: sta + 0.04, traf: true, r: R_EK(GUZIK[1] + 42) },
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
  const P0 = S_SW - 3.6 + 2 * SKOK
  const ZA = 1.9 // na końcu przerwa stoi tuż za czujnikiem, żeby było ją widać
  const KONP = S_SW + ZA + 4 * SKOK
  const P = (t: number) => lerp(lerp(P0, P0 + 6.4, k(t, ETK - 0.4, ETK, IO)), KONP, k(t, ODT, zac, (x) => (x < 0.12 ? (x * x) / 0.24 : x > 0.88 ? 0.88 - ((1 - x) * (1 - x)) / 0.24 : x - 0.06) / 0.88))
  /** 1 = w czujniku przerwa albo sam podkład */
  const przerwa = (t: number) => {
    const p = P(t)
    if (S_SW > p - 2 * SKOK) return 1
    const q = ((((p - S_SW) / SKOK) % 1) + 1) % 1
    const b = Math.min(q, 1 - q) * SKOK
    return 1 - k(b, 0.15, 0.3)
  }
  const k5: Kl[] = [
    { t: s5 - 0.1, az: 50, el: 22, d: 58 * F, cel: M(4 + P2W, 28.6, 6), fov: 28 },
    { t: czu + 0.1, az: 33, el: 38, d: 19, cel: M(XS + 0.5, 26.6, 7.0), fov: 28 },
    { t: T(5, 'bez') + 0.1, az: 22, el: 48, d: 29 * FE, cel: M(XS + 1.8 + 0.4 * (SZ - 10.2), 26.6, 10), fov: 28 },
    { t: mie, az: 34, el: 38, d: 21, cel: M(XS + 0.8, 26.8, 7.4), fov: 28 },
    { t: ETK, az: 27, el: 40, d: 18.5, cel: M(XS + 0.6, 26.6, 7.2), fov: 28 },
    { t: ODT + 0.7, az: 33, el: 42, d: 23, cel: M(XS + 1.2, 26.7, 8.2), fov: 28 },
    { t: zac, az: 28, el: 45, d: 21.5, cel: M(XS + 1.2, 26.7, 8.2), fov: 28 },
    { t: s7 + 0.3, az: 23, el: 47, d: 20.5, cel: M(XS + 1.2, 26.7, 8.2), fov: 28 },
  ]
  pasami(B, s5 - 0.12, (d, t) => {
    domyslnie(d)
    przyCzujniku(d)
    const p = P(t)
    const gr = p - 2 * SKOK
    const wys = 2.6
    d.etykiety({ posuw: p, wystaje: Math.min(wys, gr), druk: 'puste' })
    if (gr < wys) wlasnaTasma(d, 'podklad', [null], false).ustaw(gr, wys, (s) => tor(s, 1), ET_X, p, 'puste', d.SZ)
    // pomiar: światło faluje, ale nie gaśnie
    const puls = t > mie && t < wra - 0.3 ? 0.8 + 0.2 * Math.cos((t - mie) * 14) : 1
    ustawCzujnik(d, { x: XS, roz: ROZ, moc: k(t, czu - 0.3, czu) * puls, zas: 1 - przerwa(t) })
    if (t > zac - 0.05) kreska(d, 0, S_SW + ZA, 0.3, ZIEL, k(t, zac - 0.05, zac + 0.15, OUT))
    const c = lot(t, k5)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  })
  B.podpis('czujnik', () => swiatlo(2.2), czu - 0.04, sam - 0.2, 330, 120)
  B.napis('sam podkład', sam - 0.04, T(5, 'drukarka') - 0.14)
  B.napis('mierzy przerwę', T(5, 'drukarka') - 0.04, wra - 0.16)
  B.napis('etykieta', T(6, 'etykieta') - 0.1, ODT - 0.1)
  B.napis('widzi różnicę', T(6, 'widzi') - 0.04, T(6, 'wie') - 0.12)
  B.napis('wie, gdzie zacząć', T(6, 'wie') - 0.02, s7 - 0.2)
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
    const Q: [number, number][] = []
    const [a, b, x0, x1] = [S_SW + 1.8, S_SW + 1.8 + SKOK - 0.3, ET_X + 0.2, ET_X + SZ - 0.2]
    for (let i = 0; i <= 8; i++) Q.push([x0, lerp(a, b, i / 8)])
    for (let i = 8; i >= 0; i--) Q.push([x1, lerp(a, b, i / 8)])
    return Q.map(([x, s]): V3 => M(x, tor(s, 1)[1] + 0.05, tor(s, 1)[0]))
  })()
  B.N.push({
    od: BEZ - 0.04,
    doo: DRK - 0.12,
    el: (t, c) => (
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, BEZ - 0.04, BEZ + 0.12) * (1 - k(t, DRK - 0.26, DRK - 0.13)) }}>
        <path d={`M${obrys.map((p) => naEkran(c, p).slice(0, 2).map((v) => v.toFixed(1)).join(' ')).join('L')}Z`} fill="none" stroke={TUSZ} strokeWidth={6} strokeDasharray="26 18" strokeDashoffset={-46 * (t - BEZ)} strokeLinejoin="round" />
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
    { t: s7 - 0.1, az: -26, el: 40, d: 30 * FE, cel: naPasku(4.4), fov: 30 },
    { t: prs, az: -12, el: 52, d: 26 * FE, cel: naPasku(4.6), fov: 30 },
    { t: wyc + 0.2, az: -6, el: 56, d: 24.5 * FE, cel: naPasku(4.6), fov: 30 },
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
  const k7b: Kl[] = [
    { t: wyc - 0.2, az: 24, el: 30, d: 32 * FE, cel: M(WX, 28.8, 19.4), fov: 28 },
    { t: CZA + 0.2, az: 13, el: 35, d: 20.5 * FE, cel: M(WX + 0.1, 28.8, 19.3), fov: 28 },
    { t: s8 + 0.3, az: 6, el: 37, d: 18.5 * FE, cel: M(WX + 0.2, 28.8, 19.3), fov: 28 },
  ]
  pasami(B, wyc - 0.16, (d, t) => {
    domyslnie(d)
    d.otworz(1)
    otwarta(d, 1)
    d.tasma.g.visible = d.wydruk.g.visible = false
    d.rolka.visible = false
    const x = czyscWalek(d, t, CZA, CZB)
    trzonek(d, [lerp(0.95, 0.55, clamp01((x + 3) / (13 + W))), 0.42, 0.55])
    const c = lot(t, k7b)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  })
  B.napis('wyczyść wałek', wyc + 0.22, bru - 0.14)
  B.napis('brudny się ślizga', bru - 0.04, s8 - 0.2)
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
    { t: s8 - 0.1, az: 22, el: 46, d: 36 * FE, cel: [0, Y, 0], fov: 28 },
    { t: prw - 0.1, az: 8, el: 66, d: 28 * FE, cel: [0.6 * FE, Y, 0.2], fov: 28 },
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
    { t: s9 - 0.1, az: 26, el: 48, d: 23 * FE, cel: naPasku(6), fov: 32 },
    { t: s9 + 0.8, az: 12, el: 44, d: 27 * FE, cel: naPasku(6), fov: 32 },
    { t: GR - 0.4, az: 8, el: 18, d: 66 * F, cel: [P2W * 0.6, 26, 14], fov: 29 },
    { t: GR + 0.3, az: 4, el: 6, d: 119 * F, cel: [P2W, 24.5, 0], fov: 28 },
    { t: s10 + 0.4, az: -2, el: 6, d: 116 * F, cel: [P2W, 24.5, 0], fov: 28 },
  ]
  const KON9 = s10 + 0.1
  const s9w = haslo({ tx: 'GOTOWE', ref: lot(got + 0.3, k9, { dryf: 0 }), szer: 0.8 })
  const p9: Poza = (d, t) => {
    domyslnie(d)
    d.etykiety({ posuw: 2 * SKOK + 1.2 + skoki(t, R9), wystaje: 13.4, druk: 'druk', ugiecie: 0.66 })
    const c = lot(t, k9)
    s9w(d, c, oknoSlowa(t, GR + 0.24, KON9 - 0.01), '#FFFFFF', { dy: -0.9 * (1 - k(t, GR + 0.24, GR + 0.52, OUT)) })
    return { kadr: c, ust: jasno(cien(c)) }
  }
  pasami(B, s9 - 0.12, p9)
  B.ujecie({ od: GR, krag: { p: naPasku(2), dl: 0.36 }, poza: wKolorze(ZIEL, p9) })
  B.napis('każda na swoim miejscu', T(9, 'trafia') - 0.04, GR - 0.06)
  for (const a of R9) B.dz('druk', a, 0.38, { dl: 0.28 })
  B.dz('uderzenie', GR + 0.3, 1)

  // ═════ 10. Dalej pomija: światło czujnika słabnie co drugi raz i w końcu gaśnie ═════
  const cz10 = T(10, 'czujnik')
  const usz = T(10, 'uszkodzony')
  const zgl = T(10, 'zgłoś')
  const k10: Kl[] = [
    { t: s10, az: 54, el: 30, d: 48, cel: M(4 + P2W, 27.6, 7), fov: 28 },
    { t: cz10 + 0.1, az: 36, el: 36, d: 26, cel: M(XS + 1, 26.8, 7.2), fov: 28 },
    { t: zgl + 0.4, az: 28, el: 38, d: 22, cel: M(XS + 0.8, 26.7, 7.0), fov: 28 },
  ]
  pasami(B, KON9, (d, t) => {
    domyslnie(d)
    // bez obudowy: wokół mechanizmu widać żółte tło
    przekroj(d)
    const p = 9 + 7 * bieg(t, KON9, cz10 + 0.3, 1)
    d.etykiety({ posuw: p, wystaje: 2.6, druk: 'puste' })
    // fala światła: pełne, przygaszone, pełne, przygaszone, a przy „uszkodzony” gaśnie do końca
    const fala = 0.56 + 0.44 * Math.cos(((t - KON9) / 0.42) * Math.PI)
    ustawCzujnik(d, { x: XS, roz: ROZ, moc: fala * (1 - k(t, usz, usz + 0.4)), zas: 1 })
    const c = lot(t, k10)
    return { kadr: c, ust: zalane(ZOLTE, { ...cien(c), podloga: false }) }
  })
  B.podpis('czujnik', () => swiatlo(0.03), cz10 - 0.04, zgl - 0.2, 380, 210)
  B.napis('może być uszkodzony', T(10, 'może') - 0.02, zgl - 0.2)
  for (let a = KON9 + 0.42; a < usz; a += 0.42) B.dz('lampka', a, 0.45)
  B.dz('prasa', usz, 0.7)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: swiatlo(0.03) })
  return q
}

export const Zt610DrukujeCoDrugaEtykiete = utworzFilm('ZT610', coDruga)
export const Zt620DrukujeCoDrugaEtykiete = utworzFilm('ZT620', coDruga)
