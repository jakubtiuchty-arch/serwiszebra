import { Easing } from 'remotion'
import { OPASKA_DL, POMARANCZ, W, WYLOT, ZIELEN, ZOLTY, zwis, type Drukarka, type Wzor } from '../hc100/model'
import type { V3 } from '../hc100/silnik'
import { IN, IO, LEWE, OUT, PAN, P_CEL, P_EL, STOL, clamp01, drga, impuls, k, kamera, lerp, miga, ust, zgas, type Klucz, type Tf, type Ujecie } from '../hc100/wspolne'

// Ruchy i ujęcia wspólne dla serii o drukarkach opasek (HC100 i ZD510-HC mają tę samą obudowę i mechanizm).
// Każdy czas przychodzi z zewnątrz (słowo lektora albo początek sceny), więc ta sama scena działa w obu wersjach.

export type Dane = { koniec: number; sceny: { od: number; do: number; tekst: string; tekstOd?: number; tekstDo?: number }[] }
export type Slowa = { sceny: { s: string; t: number }[][] }
/** zd = wersja ZD510-HC, kon = koniec filmu (s) */
export type Ctx = { T: Tf; S: (n: number) => number; zd: boolean; kon: number }

export const LIN = Easing.linear
export const PLYN = Easing.inOut(Easing.poly(3))
export const pom = (moc: number) => ({ kolor: POMARANCZ, moc })
export const zie = (moc = 1) => ({ kolor: ZIELEN, moc })
export const obieMigaja = (d: Drukarka, t: number, t0: number) => d.lampy(pom(miga(t, t0)), pom(miga(t, t0)))

/** tempo druku: 2 cale na sekundę */
export const V_DRUKU = 5.1

/** Opaska wychodzi ze szczeliny od chwili t0 i staje w t1 (dł0 = ile wystaje na początku). */
export const drukuj = (d: Drukarka, t: number, t0: number, t1: number, wzor: Wzor = 'dobra', dl0 = 0, kat = 0.05) => {
  const dl = dl0 + V_DRUKU * clamp01((t - t0) / (t1 - t0)) * (t1 - t0) - 0.25 * impuls(t, t1, 0.16)
  d.opaska.ustaw(dl, zwis(WYLOT.z, WYLOT.y, kat + 0.02 * drga(t, t1, 7, 6)), 0, wzor)
  return dl
}

/** Kaseta wpada z boku nad gniazdo i zatrzaskuje się w chwili b. */
export const wpada = (d: Drukarka, t: number, a: number, b: number, skad = 22) => {
  d.ustawKasete(lerp(15.2, 0, k(t, a + 0.06, b, Easing.in(Easing.poly(1.6)))), true, 1)
  d.kaseta.position.x = lerp(skad, 0, k(t, a, a + 0.28, OUT))
  d.g.position.y = -0.12 * impuls(t, b, 0.14)
}

/** Naciśnięcie wysuwania w chwili p, a kaseta tylko drga i nie wychodzi. */
export const szarpie = (d: Drukarka, t: number, ...p: number[]) => {
  let g = 0
  let r = 0
  let w = 0
  for (const a of p) {
    w += impuls(t, a, 0.32)
    g += Math.max(0, drga(t, a + 0.12, 5, 4.5))
    r += drga(t, a + 0.12, 8, 4)
  }
  d.wcisnij(Math.min(1, w))
  d.ustawKasete(0.5 * g)
  d.kaseta.rotation.z = 0.012 * r
}

/** Po włączeniu panel przechodzi przez kolory, potem wypełnia się na zielono. */
export const rozruch = (d: Drukarka, q: number) => {
  const kol = q < 0.24 ? ZIELEN : q < 0.48 ? ZOLTY : q < 0.74 ? POMARANCZ : ZIELEN
  d.lampy({ kolor: kol, moc: q < 0 ? 0 : q < 0.74 ? 0.95 : 1, wypel: q < 0.74 ? 1.1 : k(q, 0.74, 1.1, OUT) * 1.03 }, pom(q > 0.48 && q < 0.74 ? 1 : 0))
}

/** Sama kaseta w powietrzu. */
export const samaKaseta = (d: Drukarka, poz: V3, obrY: number, pelna: number, obrX = 0) => {
  d.tylko(d.kaseta)
  d.ustawKasete(0, true, pelna)
  d.kaseta.position.set(...poz)
  d.kaseta.rotation.set(obrX, obrY, 0)
}

/** Płaska opaska na stole, widok z góry; lewa = położenie krawędzi wiodącej (cm w prawo od środka kadru). */
export const naStole = (d: Drukarka, lewa: number, wzor: Wzor) => {
  d.tylko(d.opaska.siatka)
  d.opaska.ustaw(OPASKA_DL, (u) => [-(lewa + OPASKA_DL) + u, 0.16 + 0.05 * Math.sin(u * 0.35)], 0, wzor)
}
export const STOL_UST = ust({ klucz: [10, 46, 26], tlo: STOL })

// ── opaska wystająca z kasety i nożyczki. Układ drukarki; kaseta musi już mieć swoje miejsce, rotation.x = 0
export const opaskaWKasecie = (d: Drukarka, t: number, o: { dl?: number; szar?: number; tnij?: number; noz?: number } = {}) => {
  const { dl = 7.4, szar = 0, tnij = 1e9, noz = tnij - 0.8 } = o
  const zw = zwis(5.9, -4.2, 0.12 + 0.02 * Math.sin(t * 2.1), 0.03, 0.0042)
  const yk = d.kaseta.position.y
  const zk = d.kaseta.position.z
  if (t < tnij) d.opaskaK.ustaw(dl + szar * 0.5, (u) => [zw(u)[0], lerp(zw(u)[1], -4.2 + 0.03 * u, clamp01(szar * 1.4))], 0, 'pusta')
  else {
    d.opaskaK.ustaw(0.28, (u) => [5.9 + u, -4.2], 7, 'pusta')
    const q = t - tnij
    if (q < 1.2)
      d.kawalek.ustaw(
        dl - 0.3,
        (u) => {
          const [z, y] = zw(u + 0.3)
          const a = -1.5 * q
          const dz = z - 9.6
          const dy = y + 4.6
          return [zk + 9.6 + dz * Math.cos(a) - dy * Math.sin(a) + 2.2 * q, yk - 4.6 + dz * Math.sin(a) + dy * Math.cos(a) + 1.5 * q - 46 * q * q]
        },
        0,
        'pusta'
      )
    d.kawalek.siatka.position.set(0, 0, 0)
  }
  const no = k(t, noz, tnij - 0.12, OUT)
  const nw = k(t, tnij + 0.14, tnij + 0.6, IN)
  if (no > 0 && nw < 1) {
    d.nozyczki.visible = true
    const roz = lerp(0.42, 0.03, k(t, tnij - 0.16, tnij + 0.02, IN))
    d.ostrza[0].rotation.z = -roz
    d.ostrza[1].rotation.z = roz
    d.nozyczki.position.set(lerp(-17, -4.9, no) - 13 * nw, yk - 4.2 - 1.5 * (1 - no), zk + 6.5 + 1.5 * (1 - no))
    d.nozyczki.rotation.set(0, 0, -Math.PI / 2)
  }
}
/** Kaseta wisi nad drukarką; chowa = o ile niżej schowana jest drukarka. */
export const kasetaNad = (d: Drukarka, gora: number, szar = 0, chowa = 0) => {
  d.ustawKasete(gora)
  d.kaseta.rotation.x = -0.02 * szar
  d.kaseta.position.z += szar * 0.6
  d.g.position.y = -chowa
  d.kaseta.position.y += chowa
}

/** Gotowa opaska wisi ze szczeliny; w chwili ode zostaje oderwana i odlatuje. */
export const oderwij = (d: Drukarka, t: number, ode: number, dl = 13.4, wzor: Wzor = 'dobra') => {
  const zz = zwis(WYLOT.z, WYLOT.y, 0.02 + 0.015 * Math.sin(t * 2.3))
  const o = k(t, ode + 0.05, ode + 0.75, IN)
  const nap = k(t, ode - 0.28, ode + 0.05)
  if (o <= 0) d.opaska.ustaw(dl, (u) => [zz(u)[0] + 0.02 * nap * u, zz(u)[1] - 0.004 * nap * u * u], 0, wzor)
  else if (o < 1) {
    const a = -0.9 * o
    const [z0, y0] = [WYLOT.z + 0.35, WYLOT.y]
    d.kawalek.ustaw(
      dl - 0.4,
      (u) => {
        const [z, y] = zz(u + 0.4)
        const dz = z - z0
        const dy = y - y0
        return [z0 + dz * Math.cos(a) - dy * Math.sin(a) + 17 * o, y0 + dz * Math.sin(a) + dy * Math.cos(a) - 9 * o * o + 1.2 * impuls(t, ode + 0.05, 0.5)]
      },
      0,
      wzor
    )
    d.kawalek.siatka.position.x = 4 * o
  }
}

/** Boczne przyciski i pokrywa: w = wciśnięcie, poka = chwila otwarcia, zam = chwila zamknięcia. */
export const pokrywa = (d: Drukarka, t: number, w: number, poka: number, zam = 1e9) => {
  d.przyciskiBok.forEach((p, i) => (p.position.x = (i ? -1 : 1) * (W / 2 - 0.22 * w)))
  const otw = k(t, poka, poka + 0.5, OUT) - k(t, zam - 0.37, zam, IN)
  d.pokrywa.rotation.x = -1.12 * otw - 0.03 * drga(t, poka + 0.42, 4, 6) * (t < zam ? 1 : 0) - 0.02 * drga(t, zam, 9, 10)
}

// ── tor karty i opaski w środku: z gniazda kasety, pod głowicą, do szczeliny i dalej na zewnątrz
export const TOR = (() => {
  const zz = zwis(12.3, 11.36, -0.04, 0.02, 0.003)
  const p: [number, number][] = []
  const A: [number, number][] = [[-9.5, 25.5], [-3.6, 18.6], [0.8, 14.2], [5.6, 12.3], [9.5, 11.75], [12.3, 11.36]]
  for (let i = 0; i < A.length - 1; i++)
    for (let j = 0; j < 30; j++) {
      const g = (n: 0 | 1) => {
        const a = A[Math.max(0, i - 1)][n]
        const b = A[i][n]
        const c = A[i + 1][n]
        const e = A[Math.min(A.length - 1, i + 2)][n]
        const x = j / 30
        return 0.5 * (2 * b + (c - a) * x + (2 * a - 5 * b + 4 * c - e) * x * x + (3 * b - a - 3 * c + e) * x * x * x)
      }
      p.push([g(0), g(1)])
    }
  const s = [0]
  for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))
  const L = s[s.length - 1]
  return {
    L,
    f: (u: number): [number, number] => {
      if (u >= L) return zz(u - L)
      let i = 0
      while (i < p.length - 2 && s[i + 1] < u) i++
      const x = clamp01((u - s[i]) / Math.max(1e-6, s[i + 1] - s[i]))
      return [lerp(p[i][0], p[i + 1][0], x), lerp(p[i][1], p[i + 1][1], x)]
    },
  }
})()
const DL_K = 15
/** Karta czyszcząca: we 0–1 = wsunięta do oporu (brzeg wystaje 6 mm), ru = o ile cm wyjechała do przodu. */
export const kartaWDrukarce = (d: Drukarka, we: number, ru: number, wyst = 0.6) => {
  if (we <= 0) return
  const tyl = TOR.L + wyst - DL_K - 13 * (1 - we) + ru
  d.kawalek.siatka.position.set(0, 0, 0)
  d.kawalek.ustaw(
    DL_K,
    (u) => {
      const s = tyl + u
      if (s >= 0) return TOR.f(s)
      const a = TOR.f(0)
      const b = TOR.f(0.3)
      const L = Math.hypot(b[0] - a[0], b[1] - a[1])
      return [a[0] + ((b[0] - a[0]) / L) * s, a[1] + ((b[1] - a[1]) / L) * s]
    },
    4,
    'pusta'
  )
}

/** Prześwietlenie: biała obudowa znika, wskazane części wysuwają się na zewnątrz. */
export type Czesc = 'czytnik' | 'glowica' | 'czujnik' | 'silnik' | 'walek'
export const przeswietl = (d: Drukarka, t: number, od: number, czesci: [Czesc, number][], kaseta = false) => {
  d.przezrocz(lerp(1, 0.13, k(t, od, od + 0.6)))
  if (!kaseta) d.ustawKasete(0, false)
  for (const [c, t0] of czesci) {
    const a = k(t, t0 - 0.1, t0 + 0.55, OUT)
    if (c === 'czytnik') {
      d.czesci.czytnik.position.set(0, 6.35 + 13.6 * a, -9.6 + 3 * a)
      d.czesci.czytnik.scale.setScalar(1 + 0.7 * a)
    } else if (c === 'glowica') {
      d.czesci.glowica.position.set(0, 12.25 + 8.5 * a, 8.35)
      d.czesci.glowica.rotation.x = lerp(0.22, 0.75, a)
    } else if (c === 'czujnik') {
      d.czujnik.visible = a > 0.01
      d.czujnik.position.set(0, 12.0 + 8.6 * a, 6.4 - 1.5 * a)
      d.czujnik.rotation.x = 0.55 * a
      d.czujnik.scale.setScalar(1 + 0.75 * a)
    } else if (c === 'silnik') {
      d.silnik.visible = true
      d.silnik.position.set(3.6 + 7.4 * a, 8.4 + 1.2 * a, 7.6)
      d.silnik.rotation.y = -0.5 * a
    } else d.czesci.walek.position.set(0, 11.05 + 10.2 * a, 10.35 + 2.4 * a)
  }
}

// ───────────────────────── gotowe ujęcia 16:9 ─────────────────────────

const ruchPat = (t: number, t0: number, f: number) => Math.sin((t - t0) * 2 * Math.PI * f)

/** Tył drukarki: wyłącznik i zasilacz. stan = czy na początku ujęcia jest włączona i podłączona. */
export const tyl = (od: number, doo: number, o: { wyl?: number; wl?: number; odl?: number; podl?: number; kaseta?: boolean; odDolu?: boolean }): Ujecie => ({
  od,
  poza: (d, t) => {
    d.ustawKasete(0, o.kaseta ?? true)
    d.wtyk.visible = true
    let x = o.podl !== undefined ? 1 : 0
    if (o.odl !== undefined) x = k(t, o.odl + 0.08, o.odl + 0.55, PLYN)
    if (o.podl !== undefined) x = 1 - k(t, o.podl + 0.05, o.podl + 0.5, PLYN)
    d.wtyk.position.set(-3.4 - 1.2 * x, 3.2 + 0.1 * x, -12.2 - 6.5 * x)
    d.wtyk.rotation.y = 0.12 * x
    // wciśnięty = włączony, wystający = wyłączony
    let wys = o.wyl === undefined && o.wl !== undefined ? 1 : 0
    if (o.wyl !== undefined && t > o.wyl + 0.08) wys = k(t, o.wyl + 0.08, o.wyl + 0.16)
    if (o.wl !== undefined && t > o.wl + 0.08) wys = 1 - k(t, o.wl + 0.08, o.wl + 0.16)
    d.wlacznik.position.z = -12.2 - 0.16 * wys + 0.12 * (impuls(t, o.wyl ?? -9, 0.16) + impuls(t, o.wl ?? -9, 0.16))
    d.lampy(zie(0), zgas)
    return {
      kadr: kamera(t, [
        { t: od, az: -152, el: 22, d: 62, cel: [-1.5, 7.5, -9], dy: 0.12 },
        { t: Math.min(doo, od + 2.1), az: -160, el: 18, d: 54, cel: [-2.6, 7.2, -12], dy: 0.13, e: OUT },
        { t: doo + 1, az: -162, el: 17.5, d: 52, cel: [-2.8, 7.0, -12], dy: 0.13, e: LIN },
      ]),
      ust: ust({ klucz: [-28, 44, -34] }),
    }
  },
})

/** Złoty chip z tyłu kasety przecierany patyczkiem. */
export const chip = (od: number, doo: number): Ujecie => ({
  od,
  poza: (d, t) => {
    samaKaseta(d, [-6, 1.95, 0], 0, 1)
    d.kaseta.rotation.set(0, 0, Math.PI / 2)
    d.patyczek.visible = true
    const we = k(t, od + 0.1, od + 0.6, OUT)
    const tr = k(t, od + 0.55, od + 0.85)
    d.patyczek.position.set(lerp(-3, 2.5 + 0.7 * ruchPat(t, od + 0.6, 1.5) * tr, we), lerp(8, 1.6, we), lerp(-12, -6.65, we))
    d.patyczek.rotation.set(-0.75, 0, -1.02)
    return {
      kadr: kamera(t, [
        { t: od, az: 160, el: 24, d: 36, cel: [0.6, 1.6, -5], so: 0.1, dy: 0.1 },
        { t: od + 1.7, az: 172, el: 19, d: 25, cel: [1.6, 1.9, -6], so: 0.12, dy: 0.13, e: OUT },
        { t: doo + 0.5, az: 176, el: 18, d: 23, cel: [1.9, 1.9, -6], so: 0.12, dy: 0.13, e: LIN },
      ]),
      ust: ust({ klucz: [18, 44, -36] }),
    }
  },
})

/** Złote piny w gnieździe: patyczek tylko góra–dół; wyj = kiedy patyczek odjeżdża. */
export const piny = (od: number, doo: number, wyj: number): Ujecie => ({
  od,
  poza: (d, t) => {
    d.ustawKasete(0, false)
    d.lampy(zie(0), zgas)
    d.patyczek.visible = true
    const we = k(t, od, od + 0.55, OUT)
    const s = k(t, od + 0.5, od + 0.8) * (1 - k(t, wyj - 0.2, wyj)) * ruchPat(t, od + 0.8, 1.15)
    const od2 = k(t, wyj, wyj + 0.55, IN)
    d.patyczek.position.set(lerp(1.5, 0.05, we) + 3 * od2, lerp(12, 5.95 + 0.72 * s, we) + 16 * od2, lerp(-5, -9.1, we) + 4 * od2)
    d.patyczek.rotation.set(0.62, 0, -0.1)
    return {
      kadr: kamera(
        t,
        [
          { t: od, az: 5, el: 60, d: 46, cel: [0, 12, -4], so: 0.1 },
          { t: od + 1.2, az: 3, el: 54, d: 29, cel: [0, 8.2, -7.6], so: 0.1, dy: 0.1, e: OUT },
          { t: doo + 0.3, az: -3, el: 53, d: 24.5, cel: [0, 8.0, -7.8], so: 0.1, dy: 0.1, e: LIN },
        ],
        0.6
      ),
      ust: ust({ klucz: [3, 60, 26], ekspozycja: 1.18 }),
    }
  },
})

/** Przytrzymany przycisk wysuwania: pierścień i licznik; zolty = HC100 (2 s: żółty, 6 s: miga), ZD510 tego nie opisuje. */
export const licznik = (t: number, a: number, b: number, ile: number) => Math.min(ile, Math.floor(ile * clamp01((t - a) / (b - a)) + 0.02))
export const trzymanie = (od: number, wci: number, pelne: number, pusc: number, zolty: boolean, dalej: Klucz[] = []): Ujecie => ({
  od,
  poza: (d, t) => {
    d.wcisnij(k(t, wci - 0.08, wci) - k(t, pusc, pusc + 0.12))
    const s = 6 * clamp01((t - wci) / (pelne - wci))
    if (!zolty || t < wci || s < 2) d.lampy(zie(), zgas)
    else d.lampy({ kolor: ZOLTY, moc: t < pelne ? 1 : t < pusc + 0.5 ? miga(t, pelne, 0.3) : 0 }, zgas)
    const x = pusc + 0.16
    d.ustawKasete(1.5 * k(t, x, x + 0.2, OUT) + 0.22 * drga(t, x + 0.18, 6, 7))
    return {
      kadr: kamera(t, [
        { t: od - 0.3, az: 9, el: 38, d: 44, cel: [0, 13.6, 5.8], dy: 0.2 },
        { t: wci + 0.1, az: 0, el: P_EL, d: 20.5, cel: [0, PAN.y + 0.3, PAN.z], fov: 24, dy: 0.06, e: OUT },
        { t: pusc, az: 0, el: P_EL, d: 17.2, cel: [0, PAN.y + 0.2, PAN.z], fov: 24, dy: 0.07, e: LIN },
        ...dalej,
      ]),
      ust: ust({ klucz: [8, 50, 34] }),
    }
  },
})

/** Zakończenie 16:9: drukarka po prawej drukuje opaskę z adresem, lewa połowa wolna na elementy YouTube. */
export const koncowka = ({ T, kon }: Ctx, n: number, od = T(n, 'zgłoś') - 0.45): Ujecie => {
  const dra = T(n, 'zgłoś') + 0.1
  const st = dra + 12.6 / V_DRUKU
  return {
    od,
    poza: (d, t) => {
      d.opaska.ustaw(Math.min(12.6, V_DRUKU * Math.max(0, t - dra)), zwis(WYLOT.z, WYLOT.y, 0.06 + 0.012 * drga(t, st, 3, 3)), 0, 'adres')
      d.lampy({ ...zie(), wir: t > dra && t < st ? t * 1.25 : undefined }, zgas)
      return {
        kadr: kamera(
          t,
          [
            { t: od, az: 38, el: 21, d: 70, cel: [-4, 9.2, 5], dy: 0.09 },
            { t: od + 1.1, az: 47, el: 19, d: 86, cel: [-11.2, 9.6, 14.0], dy: 0.075, e: OUT },
            { t: st + 0.3, az: 48, el: 18.5, d: 87, cel: [-11.4, 9.6, 14.2], dy: 0.075, e: LIN },
            { t: kon + 9, az: 48, el: 18.5, d: 87, cel: [-11.4, 9.6, 14.2], dy: 0.075 },
          ],
          1 - k(t, st, st + 1)
        ),
        ust: ust(),
      }
    },
  }
}

/** Zakończenie Shorta: ta sama opaska, kadr pionowy. */
export const koncowkaPion = ({ T, kon }: Ctx, n: number, od = T(n, 'zgłoś') - 0.35): Ujecie => {
  const dra = T(n, 'zgłoś') + 0.05
  const st = dra + 11.4 / V_DRUKU
  return {
    od,
    poza: (d, t) => {
      d.opaska.ustaw(Math.min(11.4, V_DRUKU * Math.max(0, t - dra)), zwis(WYLOT.z, WYLOT.y, 0.06 + 0.012 * drga(t, st, 3, 3)), 0, 'adres')
      d.lampy({ ...zie(), wir: t > dra && t < st ? t * 1.25 : undefined }, zgas)
      return {
        kadr: kamera(
          t,
          [
            { t: od, az: 30, el: 24, d: 108, cel: [1, 8.5, 3], dy: 0.05 },
            { t: od + 1, az: 46, el: 21, d: 131, cel: [1.2, 8.4, 7.2], dy: 0.05, e: OUT },
            { t: kon + 9, az: 47, el: 21, d: 129, cel: [1.2, 8.4, 7.2], dy: 0.05, e: LIN },
          ],
          1 - k(t, st, st + 1)
        ),
        ust: ust(),
      }
    },
  }
}

export { IN, IO, LEWE, OUT, PAN, P_CEL, P_EL, clamp01, drga, impuls, k, kamera, lerp, miga, ust, zgas }
